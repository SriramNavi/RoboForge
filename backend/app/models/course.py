from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.lesson import Lesson
    from app.models.module import Module
    from app.models.purchase import Purchase
    from app.models.resource import Resource


class Course(SQLModel, table=True):
    __tablename__ = "courses"

    id: int | None = Field(default=None, primary_key=True)
    title: str = Field(index=True, max_length=200)
    slug: str = Field(index=True, unique=True, max_length=220)
    subtitle: str = Field(default="", max_length=280)
    description: str
    level: str = Field(index=True, max_length=80)
    domain: str = Field(index=True, max_length=120)
    price_inr: int = Field(default=0, ge=0)
    is_published: bool = Field(default=False, index=True)
    thumbnail_url: str | None = Field(default=None, max_length=500)
    duration_text: str = Field(default="", max_length=120)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

    modules: list["Module"] = Relationship(back_populates="course")
    lessons: list["Lesson"] = Relationship(back_populates="course")
    resources: list["Resource"] = Relationship(back_populates="course")
    purchases: list["Purchase"] = Relationship(back_populates="course")
