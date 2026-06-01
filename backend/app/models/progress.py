from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.lesson import Lesson
    from app.models.user import User


class Progress(SQLModel, table=True):
    __tablename__ = "progress"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    lesson_id: int = Field(foreign_key="lessons.id", index=True)
    completed: bool = Field(default=False, index=True)
    completed_at: datetime | None = Field(default=None)

    user: "User" = Relationship(back_populates="progress_items")
    lesson: "Lesson" = Relationship(back_populates="progress_items")

    @classmethod
    def completed_now(cls, user_id: int, course_id: int, lesson_id: int) -> "Progress":
        return cls(
            user_id=user_id,
            course_id=course_id,
            lesson_id=lesson_id,
            completed=True,
            completed_at=datetime.now(UTC),
        )
