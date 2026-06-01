from datetime import UTC, datetime
from typing import TYPE_CHECKING, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.lesson import Lesson


class Resource(SQLModel, table=True):
    __tablename__ = "resources"

    id: int | None = Field(default=None, primary_key=True)
    lesson_id: int | None = Field(default=None, foreign_key="lessons.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    title: str = Field(max_length=200)
    file_url: str = Field(max_length=500)
    file_type: str = Field(max_length=50)
    is_premium: bool = Field(default=True, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

    course: "Course" = Relationship(back_populates="resources")
    lesson: Optional["Lesson"] = Relationship(back_populates="resources")
