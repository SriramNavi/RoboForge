import hmac
import uuid
from datetime import UTC, datetime
from hashlib import sha256
from typing import Any

import razorpay
from fastapi import HTTPException, status
from sqlmodel import Session, select

from app.core.config import get_settings
from app.models.course import Course
from app.models.payment import PaymentLog
from app.models.purchase import Purchase, PurchaseStatus
from app.models.user import User
from app.services.lms_service import ensure_enrollment, notify, validate_coupon
from app.models.lms import Coupon, NotificationType
from app.services.course_service import has_successful_purchase


class PaymentService:
    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_development_credentials(self) -> bool:
        return (
            self.settings.razorpay_key_secret in {"xxxxx", "change_me", ""}
            or "xxxxx" in self.settings.razorpay_key_id
        )

    def create_order(self, session: Session, user: User, course: Course, coupon_code: str | None = None) -> dict[str, Any]:
        if course.price_inr <= 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Course is free")
        if has_successful_purchase(session, user.id, course.id):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Course is already unlocked")

        coupon, discount_inr, final_amount_inr, coupon_message = validate_coupon(session, coupon_code, course)
        if final_amount_inr <= 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Discount cannot reduce checkout below INR 1")

        amount_paise = final_amount_inr * 100
        if self.is_development_credentials:
            order = {"id": f"order_dev_{uuid.uuid4().hex[:18]}", "amount": amount_paise, "currency": "INR"}
        else:
            client = razorpay.Client(auth=(self.settings.razorpay_key_id, self.settings.razorpay_key_secret))
            order = client.order.create(
                {
                    "amount": amount_paise,
                    "currency": "INR",
                    "receipt": f"course_{course.id}_user_{user.id}",
                    "notes": {"course_id": str(course.id), "user_id": str(user.id), "coupon_code": coupon.code if coupon else ""},
                }
            )

        purchase = Purchase(
            user_id=user.id,
            course_id=course.id,
            coupon_id=coupon.id if coupon else None,
            razorpay_order_id=order["id"],
            amount_inr=final_amount_inr,
            currency=order.get("currency", "INR"),
            status=PurchaseStatus.CREATED,
        )
        session.add(purchase)
        session.add(
            PaymentLog(
                user_id=user.id,
                course_id=course.id,
                event_type="order_created",
                raw_payload={
                    "order": order,
                    "coupon_code": coupon.code if coupon else None,
                    "coupon_message": coupon_message,
                    "original_amount_inr": course.price_inr,
                    "discount_inr": discount_inr,
                    "final_amount_inr": final_amount_inr,
                },
            )
        )
        session.commit()
        order["original_amount_inr"] = course.price_inr
        order["discount_inr"] = discount_inr
        order["final_amount_inr"] = final_amount_inr
        order["coupon_id"] = coupon.id if coupon else None
        return order

    def verify_payment(
        self,
        session: Session,
        user: User,
        course: Course,
        razorpay_order_id: str,
        razorpay_payment_id: str,
        razorpay_signature: str,
    ) -> Purchase:
        purchase = session.exec(
            select(Purchase).where(
                Purchase.user_id == user.id,
                Purchase.course_id == course.id,
                Purchase.razorpay_order_id == razorpay_order_id,
            )
        ).first()
        if not purchase:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment order not found")
        if purchase.status == PurchaseStatus.SUCCESS:
            return purchase

        if not verify_razorpay_signature(
            razorpay_order_id=razorpay_order_id,
            razorpay_payment_id=razorpay_payment_id,
            razorpay_signature=razorpay_signature,
            key_secret=self.settings.razorpay_key_secret,
        ):
            purchase.status = PurchaseStatus.FAILED
            purchase.updated_at = datetime.now(UTC)
            session.add(purchase)
            session.add(
                PaymentLog(
                    user_id=user.id,
                    course_id=course.id,
                    event_type="payment_signature_failed",
                    raw_payload={
                        "razorpay_order_id": razorpay_order_id,
                        "razorpay_payment_id": razorpay_payment_id,
                    },
                )
            )
            session.commit()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid payment signature")

        duplicate = session.exec(
            select(Purchase).where(
                Purchase.user_id == user.id,
                Purchase.course_id == course.id,
                Purchase.status == PurchaseStatus.SUCCESS,
            )
        ).first()
        if duplicate and duplicate.id != purchase.id:
            return duplicate

        purchase.razorpay_payment_id = razorpay_payment_id
        purchase.razorpay_signature = razorpay_signature
        purchase.status = PurchaseStatus.SUCCESS
        purchase.updated_at = datetime.now(UTC)
        session.add(purchase)
        if purchase.coupon_id:
            coupon = session.get(Coupon, purchase.coupon_id)
            if coupon:
                coupon.used_count += 1
                session.add(coupon)
        ensure_enrollment(session, user.id, course.id)
        notify(
            session,
            user.id,
            "Course unlocked",
            f"{course.title} is now unlocked in your dashboard.",
            NotificationType.PAYMENT,
        )
        session.add(
            PaymentLog(
                user_id=user.id,
                course_id=course.id,
                event_type="payment_verified",
                raw_payload={
                    "razorpay_order_id": razorpay_order_id,
                    "razorpay_payment_id": razorpay_payment_id,
                },
            )
        )
        session.commit()
        session.refresh(purchase)
        return purchase


def verify_razorpay_signature(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    key_secret: str,
) -> bool:
    payload = f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8")
    digest = hmac.new(key_secret.encode("utf-8"), payload, sha256).hexdigest()
    return hmac.compare_digest(digest, razorpay_signature)
