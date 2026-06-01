from datetime import datetime

from pydantic import BaseModel, Field


class ResourceRead(BaseModel):
    id: int
    lesson_id: int | None
    course_id: int
    title: str
    file_url: str
    file_type: str
    is_premium: bool
    is_locked: bool = False


class LessonSummary(BaseModel):
    id: int
    module_id: int
    course_id: int
    title: str
    slug: str
    is_free_preview: bool
    estimated_minutes: int
    order_index: int
    is_locked: bool = False
    completed: bool = False


class ModuleRead(BaseModel):
    id: int
    course_id: int
    title: str
    description: str
    order_index: int
    lessons: list[LessonSummary] = []


class CourseListItem(BaseModel):
    id: int
    title: str
    slug: str
    subtitle: str
    description: str
    level: str
    domain: str
    price_inr: int
    is_published: bool
    thumbnail_url: str | None
    duration_text: str
    modules_count: int = 0
    lessons_count: int = 0
    progress_percent: int = 0
    purchased: bool = False


class CourseDetail(CourseListItem):
    created_at: datetime
    updated_at: datetime
    modules: list[ModuleRead] = []
    resources: list[ResourceRead] = []
    what_you_will_build: list[str] = []
    tools_required: list[str] = []
    prerequisites: list[str] = []


class CourseCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    slug: str = Field(min_length=3, max_length=220)
    subtitle: str = Field(default="", max_length=280)
    description: str = Field(min_length=20)
    level: str = Field(min_length=2, max_length=80)
    domain: str = Field(min_length=2, max_length=120)
    price_inr: int = Field(default=0, ge=0)
    is_published: bool = False
    thumbnail_url: str | None = Field(default=None, max_length=500)
    duration_text: str = Field(default="", max_length=120)


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    slug: str | None = Field(default=None, min_length=3, max_length=220)
    subtitle: str | None = Field(default=None, max_length=280)
    description: str | None = Field(default=None, min_length=20)
    level: str | None = Field(default=None, min_length=2, max_length=80)
    domain: str | None = Field(default=None, min_length=2, max_length=120)
    price_inr: int | None = Field(default=None, ge=0)
    is_published: bool | None = None
    thumbnail_url: str | None = Field(default=None, max_length=500)
    duration_text: str | None = Field(default=None, max_length=120)


class ModuleCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = ""
    order_index: int = 0


class ModuleUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = None
    order_index: int | None = None


class LessonCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    slug: str = Field(min_length=3, max_length=220)
    content: str = Field(min_length=20)
    video_url: str | None = Field(default=None, max_length=500)
    is_free_preview: bool = False
    order_index: int = 0
    estimated_minutes: int = Field(default=15, ge=1)


class LessonUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    slug: str | None = Field(default=None, min_length=3, max_length=220)
    content: str | None = Field(default=None, min_length=20)
    video_url: str | None = Field(default=None, max_length=500)
    is_free_preview: bool | None = None
    order_index: int | None = None
    estimated_minutes: int | None = Field(default=None, ge=1)


class ResourceCreate(BaseModel):
    lesson_id: int | None = None
    course_id: int
    title: str = Field(min_length=3, max_length=200)
    file_url: str = Field(min_length=1, max_length=500)
    file_type: str = Field(min_length=2, max_length=50)
    is_premium: bool = True


class ResourceUpdate(BaseModel):
    lesson_id: int | None = None
    title: str | None = Field(default=None, min_length=3, max_length=200)
    file_url: str | None = Field(default=None, min_length=1, max_length=500)
    file_type: str | None = Field(default=None, min_length=2, max_length=50)
    is_premium: bool | None = None
