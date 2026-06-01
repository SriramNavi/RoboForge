from datetime import UTC, datetime

from sqlalchemy import Column, JSON
from sqlmodel import Field, SQLModel


class PaymentLog(SQLModel, table=True):
    __tablename__ = "payment_logs"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int | None = Field(default=None, foreign_key="users.id", index=True)
    course_id: int | None = Field(default=None, foreign_key="courses.id", index=True)
    provider: str = Field(default="razorpay", max_length=80)
    event_type: str = Field(max_length=120)
    raw_payload: dict = Field(default_factory=dict, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
