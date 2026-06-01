from datetime import datetime

from pydantic import BaseModel, Field

from app.models.lab import LabAccessLevel, LabDifficulty, LabProgressStatus


class LabChallengeRead(BaseModel):
    id: int
    lab_id: int
    title: str
    description: str
    success_criteria_json: dict
    order_index: int
    completed: bool = False


class LabRead(BaseModel):
    id: int
    title: str
    slug: str
    short_description: str
    description: str
    category: str
    difficulty: LabDifficulty
    access_level: LabAccessLevel
    linked_course_id: int | None
    linked_course_slug: str | None = None
    linked_course_title: str | None = None
    preview_duration_seconds: int = 180
    requires_course_unlock: bool = True
    allow_guest_preview: bool = True
    estimated_minutes: int
    thumbnail_url: str | None
    is_published: bool
    order_index: int
    created_at: datetime
    updated_at: datetime
    is_locked: bool = False
    access_message: str | None = None
    progress_percentage: int = 0
    progress_status: LabProgressStatus = LabProgressStatus.NOT_STARTED
    challenges: list[LabChallengeRead] = []


class LabProgressRead(BaseModel):
    id: int | None = None
    user_id: int
    lab_id: int
    status: LabProgressStatus
    progress_percentage: int
    preview_seconds_used: int = 0
    preview_expired: bool = False
    last_state_json: dict | None = None
    completed_at: datetime | None = None
    updated_at: datetime | None = None
    completed_challenge_ids: list[int] = []


class LabProgressSummary(BaseModel):
    lab_id: int
    lab_slug: str
    lab_title: str
    category: str
    access_level: LabAccessLevel
    estimated_minutes: int
    preview_duration_seconds: int = 180
    requires_course_unlock: bool = True
    allow_guest_preview: bool = True
    status: LabProgressStatus
    progress_percentage: int
    completed_at: datetime | None = None
    updated_at: datetime | None = None


class LabProgressSaveRequest(BaseModel):
    status: LabProgressStatus | None = None
    progress_percentage: int = Field(default=0, ge=0, le=100)
    last_state_json: dict | None = None
    completed_challenge_ids: list[int] = []


class LabSessionRead(BaseModel):
    lab_slug: str
    has_full_access: bool
    can_preview: bool
    preview_duration_seconds: int
    preview_seconds_used: int = 0
    preview_expired: bool = False
    last_state_json: dict | None = None
    access_message: str | None = None


class LabSessionTickRequest(BaseModel):
    preview_seconds_used: int = Field(default=0, ge=0)
    preview_expired: bool = False
    last_state_json: dict | None = None


class LabAttemptCreate(BaseModel):
    input_state_json: dict = Field(default_factory=dict)
    result_state_json: dict = Field(default_factory=dict)
    score: int | None = Field(default=None, ge=0, le=100)


class LabAttemptRead(BaseModel):
    id: int
    user_id: int
    lab_id: int
    input_state_json: dict
    result_state_json: dict
    score: int | None
    created_at: datetime


class LabCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    slug: str = Field(min_length=3, max_length=220)
    short_description: str = Field(min_length=3, max_length=280)
    description: str = Field(min_length=10)
    category: str = Field(min_length=2, max_length=120)
    difficulty: LabDifficulty = LabDifficulty.BEGINNER
    access_level: LabAccessLevel = LabAccessLevel.FREE
    linked_course_id: int | None = None
    preview_duration_seconds: int = Field(default=180, ge=1)
    requires_course_unlock: bool = True
    allow_guest_preview: bool = True
    estimated_minutes: int = Field(default=20, ge=1)
    thumbnail_url: str | None = Field(default=None, max_length=500)
    is_published: bool = False
    order_index: int = 0


class LabUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    slug: str | None = Field(default=None, min_length=3, max_length=220)
    short_description: str | None = Field(default=None, min_length=3, max_length=280)
    description: str | None = Field(default=None, min_length=10)
    category: str | None = Field(default=None, min_length=2, max_length=120)
    difficulty: LabDifficulty | None = None
    access_level: LabAccessLevel | None = None
    linked_course_id: int | None = None
    preview_duration_seconds: int | None = Field(default=None, ge=1)
    requires_course_unlock: bool | None = None
    allow_guest_preview: bool | None = None
    estimated_minutes: int | None = Field(default=None, ge=1)
    thumbnail_url: str | None = Field(default=None, max_length=500)
    is_published: bool | None = None
    order_index: int | None = None


class LabChallengeCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=3)
    success_criteria_json: dict = Field(default_factory=dict)
    order_index: int = 0


class LabChallengeUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, min_length=3)
    success_criteria_json: dict | None = None
    order_index: int | None = None
