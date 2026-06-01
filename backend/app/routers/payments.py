import json
import hmac
from datetime import UTC, datetime
from hashlib import sha256
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlmodel import select

from app.core.dependencies import SessionDep, get_current_user
from app.models.lms import Coupon, NotificationType
from app.models.payment import PaymentLog
from app.models.purchase import Purchase, PurchaseStatus
from app.models.user import User
from app.schemas.payment import CreateOrderRequest, CreateOrderResponse, VerifyPaymentRequest, VerifyPaymentResponse
from app.services.course_service import get_course_or_404
from app.services.lms_service import ensure_enrollment, notify
from app.services.payment_service import PaymentService

router = APIRouter(prefix="/payments", tags=["payments"])


@router.post("/create-order", response_model=CreateOrderResponse)
def create_order(
    payload: CreateOrderRequest,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> CreateOrderResponse:
    course = get_course_or_404(session, payload.course_id)
    order = PaymentService().create_order(session, current_user, course, payload.coupon_code)
    return CreateOrderResponse(
        order_id=order["id"],
        amount=order["amount"],
        currency=order.get("currency", "INR"),
        key_id=PaymentService().settings.razorpay_key_id,
        course_id=course.id,
        course_slug=course.slug,
        course_title=course.title,
        original_amount_inr=order["original_amount_inr"],
        discount_inr=order["discount_inr"],
        final_amount_inr=order["final_amount_inr"],
    )


@router.post("/verify", response_model=VerifyPaymentResponse)
def verify_payment(
    payload: VerifyPaymentRequest,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> VerifyPaymentResponse:
    course = get_course_or_404(session, payload.course_id)
    PaymentService().verify_payment(
        session=session,
        user=current_user,
        course=course,
        razorpay_order_id=payload.razorpay_order_id,
        razorpay_payment_id=payload.razorpay_payment_id,
        razorpay_signature=payload.razorpay_signature,
    )
    return VerifyPaymentResponse(
        success=True,
        course_slug=course.slug,
        message="Payment verified and course unlocked",
    )


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    session: SessionDep,
    x_razorpay_signature: Annotated[str | None, Header(alias="X-Razorpay-Signature")] = None,
) -> dict:
    raw_body = await request.body()
    settings = PaymentService().settings
    if not x_razorpay_signature:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing Razorpay webhook signature")

    expected = hmac.new(settings.razorpay_webhook_secret.encode("utf-8"), raw_body, sha256).hexdigest()
    if not hmac.compare_digest(expected, x_razorpay_signature):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid Razorpay webhook signature")

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid webhook payload") from exc

    event_type = payload.get("event", "unknown")
    entity_payload = payload.get("payload", {})
    payment_entity = entity_payload.get("payment", {}).get("entity", {})
    order_entity = entity_payload.get("order", {}).get("entity", {})
    refund_entity = entity_payload.get("refund", {}).get("entity", {})
    order_id = payment_entity.get("order_id") or order_entity.get("id") or refund_entity.get("order_id")

    purchase = None
    if order_id:
        purchase = session.exec(select(Purchase).where(Purchase.razorpay_order_id == order_id)).first()

    session.add(
        PaymentLog(
            user_id=purchase.user_id if purchase else None,
            course_id=purchase.course_id if purchase else None,
            event_type=f"webhook:{event_type}",
            raw_payload=payload,
        )
    )

    if purchase and event_type in {"payment.captured", "order.paid"}:
        if purchase.status != PurchaseStatus.SUCCESS:
            purchase.razorpay_payment_id = payment_entity.get("id") or purchase.razorpay_payment_id
            purchase.status = PurchaseStatus.SUCCESS
            purchase.updated_at = datetime.now(UTC)
            session.add(purchase)
            if purchase.coupon_id:
                coupon = session.get(Coupon, purchase.coupon_id)
                if coupon:
                    coupon.used_count += 1
                    session.add(coupon)
            ensure_enrollment(session, purchase.user_id, purchase.course_id)
            notify(
                session,
                purchase.user_id,
                "Course unlocked",
                f"{purchase.course.title} is now unlocked in your dashboard.",
                NotificationType.PAYMENT,
            )
    elif purchase and event_type in {"payment.failed", "order.payment_failed"}:
        if purchase.status != PurchaseStatus.SUCCESS:
            purchase.status = PurchaseStatus.FAILED
            purchase.updated_at = datetime.now(UTC)
            session.add(purchase)
    elif purchase and event_type.startswith("refund."):
        purchase.status = PurchaseStatus.REFUNDED
        purchase.updated_at = datetime.now(UTC)
        session.add(purchase)

    session.commit()
    return {"received": True, "provider": "razorpay", "event": event_type, "matched_purchase": bool(purchase)}


@router.get("/my-purchases")
def my_purchases(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> list[dict]:
    rows = session.exec(select(Purchase).where(Purchase.user_id == current_user.id).order_by(Purchase.created_at.desc())).all()
    return [
        {
            "id": purchase.id,
            "course_id": purchase.course_id,
            "amount_inr": purchase.amount_inr,
            "currency": purchase.currency,
            "provider": purchase.provider,
            "status": purchase.status,
            "razorpay_order_id": purchase.razorpay_order_id,
            "razorpay_payment_id": purchase.razorpay_payment_id,
            "coupon_id": purchase.coupon_id,
            "created_at": purchase.created_at,
        }
        for purchase in rows
    ]
