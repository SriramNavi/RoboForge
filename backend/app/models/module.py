from typing import TYPE_CHECKING

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.lesson import Lesson


class Module(SQLModel, table=True):
    __tablename__ = "modules"

    id: int | None = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    title: str = Field(max_length=200)
    description: str = Field(default="")
    order_index: int = Field(default=0, index=True)

    course: "Course" = Relationship(back_populates="modules")
    lessons: list["Lesson"] = Relationship(back_populates="module")
