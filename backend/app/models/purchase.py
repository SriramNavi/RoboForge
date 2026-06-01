from datetime import UTC, datetime
from enum import Enum
from typing import TYPE_CHECKING

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.user import User


class PurchaseStatus(str, Enum):
    CREATED = "CREATED"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    REFUNDED = "REFUNDED"


class Purchase(SQLModel, table=True):
    __tablename__ = "purchases"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    coupon_id: int | None = Field(default=None, foreign_key="coupons.id", index=True)
    provider: str = Field(default="razorpay", max_length=40)
    razorpay_order_id: str = Field(index=True, max_length=120)
    razorpay_payment_id: str | None = Field(default=None, index=True, max_length=120)
    razorpay_signature: str | None = Field(default=None, max_length=255)
    amount_inr: int = Field(ge=0)
    currency: str = Field(default="INR", max_length=8)
    status: PurchaseStatus = Field(default=PurchaseStatus.CREATED, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

    user: "User" = Relationship(back_populates="purchases")
    course: "Course" = Relationship(back_populates="purchases")
