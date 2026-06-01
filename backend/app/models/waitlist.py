from datetime import UTC, datetime

from sqlmodel import Field, SQLModel


class WaitlistSignup(SQLModel, table=True):
    __tablename__ = "waitlist_signups"

    id: int | None = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True, max_length=255)
    source: str = Field(default="landing", max_length=80)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
