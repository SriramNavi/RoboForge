from pydantic import BaseModel

from app.schemas.course import ResourceRead


class LessonRead(BaseModel):
    id: int
    module_id: int
    course_id: int
    course_slug: str
    title: str
    slug: str
    content: str
    video_url: str | None
    is_free_preview: bool
    order_index: int
    estimated_minutes: int
    completed: bool = False
    resources: list[ResourceRead] = []
    previous_lesson_slug: str | None = None
    next_lesson_slug: str | None = None


class LockedLessonResponse(BaseModel):
    detail: str = "This lesson is part of the paid course."
    course_id: int
    course_slug: str
    course_title: str
    price_inr: int
