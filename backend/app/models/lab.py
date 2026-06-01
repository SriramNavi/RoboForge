from datetime import UTC, datetime
from enum import Enum

from sqlalchemy import JSON, Column, UniqueConstraint
from sqlmodel import Field, SQLModel


class LabDifficulty(str, Enum):
    BEGINNER = "Beginner"
    INTERMEDIATE = "Intermediate"
    ADVANCED = "Advanced"


class LabAccessLevel(str, Enum):
    FREE = "FREE"
    COURSE_LOCKED = "COURSE_LOCKED"
    PREMIUM = "PREMIUM"


class LabProgressStatus(str, Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class Lab(SQLModel, table=True):
    __tablename__ = "labs"

    id: int | None = Field(default=None, primary_key=True)
    title: str = Field(index=True, max_length=200)
    slug: str = Field(index=True, unique=True, max_length=220)
    short_description: str = Field(max_length=280)
    description: str
    category: str = Field(index=True, max_length=120)
    difficulty: LabDifficulty = Field(default=LabDifficulty.BEGINNER, index=True)
    access_level: LabAccessLevel = Field(default=LabAccessLevel.FREE, index=True)
    linked_course_id: int | None = Field(default=None, foreign_key="courses.id", index=True)
    preview_duration_seconds: int = Field(default=180, ge=1)
    requires_course_unlock: bool = Field(default=True, index=True)
    allow_guest_preview: bool = Field(default=True, index=True)
    estimated_minutes: int = Field(default=20, ge=1)
    thumbnail_url: str | None = Field(default=None, max_length=500)
    is_published: bool = Field(default=False, index=True)
    order_index: int = Field(default=0, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class LabProgress(SQLModel, table=True):
    __tablename__ = "lab_progress"
    __table_args__ = (UniqueConstraint("user_id", "lab_id", name="uq_lab_progress_user_lab"),)

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    lab_id: int = Field(foreign_key="labs.id", index=True)
    status: LabProgressStatus = Field(default=LabProgressStatus.NOT_STARTED, index=True)
    progress_percentage: int = Field(default=0, ge=0, le=100)
    preview_seconds_used: int = Field(default=0, ge=0)
    preview_expired: bool = Field(default=False, index=True)
    last_state_json: dict | None = Field(default=None, sa_column=Column(JSON, nullable=True))
    completed_at: datetime | None = None
    updated_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class LabAttempt(SQLModel, table=True):
    __tablename__ = "lab_attempts"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    lab_id: int = Field(foreign_key="labs.id", index=True)
    input_state_json: dict = Field(default_factory=dict, sa_column=Column(JSON, nullable=False))
    result_state_json: dict = Field(default_factory=dict, sa_column=Column(JSON, nullable=False))
    score: int | None = Field(default=None, ge=0, le=100)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class LabChallenge(SQLModel, table=True):
    __tablename__ = "lab_challenges"

    id: int | None = Field(default=None, primary_key=True)
    lab_id: int = Field(foreign_key="labs.id", index=True)
    title: str = Field(max_length=200)
    description: str
    success_criteria_json: dict = Field(default_factory=dict, sa_column=Column(JSON, nullable=False))
    order_index: int = Field(default=0, index=True)


class LabChallengeProgress(SQLModel, table=True):
    __tablename__ = "lab_challenge_progress"
    __table_args__ = (
        UniqueConstraint("user_id", "lab_challenge_id", name="uq_lab_challenge_progress_user_challenge"),
    )

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    lab_challenge_id: int = Field(foreign_key="lab_challenges.id", index=True)
    completed: bool = Field(default=False, index=True)
    completed_at: datetime | None = None
