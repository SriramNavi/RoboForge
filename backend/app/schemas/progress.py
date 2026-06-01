from datetime import datetime

from pydantic import BaseModel


class LessonProgressRead(BaseModel):
    lesson_id: int
    course_id: int
    completed: bool
    completed_at: datetime | None


class CourseProgressRead(BaseModel):
    course_id: int
    course_slug: str
    course_title: str
    total_lessons: int
    completed_lessons: int
    progress_percent: int
    next_lesson_slug: str | None = None


class DashboardProgress(BaseModel):
    courses: list[CourseProgressRead]
    completed_lessons: int
    purchased_course_ids: list[int]
