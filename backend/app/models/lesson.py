from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.module import Module
    from app.models.progress import Progress
    from app.models.resource import Resource


class Lesson(SQLModel, table=True):
    __tablename__ = "lessons"

    id: int | None = Field(default=None, primary_key=True)
    module_id: int = Field(foreign_key="modules.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    title: str = Field(max_length=200)
    slug: str = Field(index=True, max_length=220)
    content: str
    video_url: str | None = Field(default=None, max_length=500)
    is_free_preview: bool = Field(default=False, index=True)
    order_index: int = Field(default=0, index=True)
    estimated_minutes: int = Field(default=15, ge=1)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

    course: "Course" = Relationship(back_populates="lessons")
    module: "Module" = Relationship(back_populates="lessons")
    resources: list["Resource"] = Relationship(back_populates="lesson")
    progress_items: list["Progress"] = Relationship(back_populates="lesson")
