from datetime import UTC, datetime
from enum import Enum

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


class EnrollmentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class CouponDiscountType(str, Enum):
    PERCENTAGE = "PERCENTAGE"
    FIXED = "FIXED"


class QuizQuestionType(str, Enum):
    SINGLE_CHOICE = "SINGLE_CHOICE"
    MULTIPLE_CHOICE = "MULTIPLE_CHOICE"
    TRUE_FALSE = "TRUE_FALSE"
    SHORT_ANSWER = "SHORT_ANSWER"


class SubmissionType(str, Enum):
    TEXT = "TEXT"
    LINK = "LINK"
    FILE = "FILE"
    MIXED = "MIXED"


class AssignmentStatus(str, Enum):
    SUBMITTED = "SUBMITTED"
    REVIEWED = "REVIEWED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class NotificationType(str, Enum):
    INFO = "INFO"
    SUCCESS = "SUCCESS"
    WARNING = "WARNING"
    PAYMENT = "PAYMENT"
    CERTIFICATE = "CERTIFICATE"
    COURSE = "COURSE"


class Enrollment(SQLModel, table=True):
    __tablename__ = "enrollments"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    status: EnrollmentStatus = Field(default=EnrollmentStatus.ACTIVE, index=True)
    enrolled_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    completed_at: datetime | None = None
    progress_percentage: int = Field(default=0, ge=0, le=100)


class Coupon(SQLModel, table=True):
    __tablename__ = "coupons"

    id: int | None = Field(default=None, primary_key=True)
    code: str = Field(index=True, unique=True, max_length=64)
    description: str = Field(default="", max_length=255)
    discount_type: CouponDiscountType
    discount_value: int = Field(ge=0)
    max_uses: int | None = Field(default=None, ge=1)
    used_count: int = Field(default=0, ge=0)
    starts_at: datetime | None = None
    expires_at: datetime | None = None
    is_active: bool = Field(default=True, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class Quiz(SQLModel, table=True):
    __tablename__ = "quizzes"

    id: int | None = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    module_id: int | None = Field(default=None, foreign_key="modules.id", index=True)
    lesson_id: int | None = Field(default=None, foreign_key="lessons.id", index=True)
    title: str = Field(max_length=200)
    description: str = Field(default="")
    passing_score_percentage: int = Field(default=70, ge=0, le=100)
    max_attempts: int | None = Field(default=None, ge=1)
    is_required_for_certificate: bool = Field(default=True, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class QuizQuestion(SQLModel, table=True):
    __tablename__ = "quiz_questions"

    id: int | None = Field(default=None, primary_key=True)
    quiz_id: int = Field(foreign_key="quizzes.id", index=True)
    question_text: str
    question_type: QuizQuestionType = Field(default=QuizQuestionType.SINGLE_CHOICE)
    options: list[str] | None = Field(default=None, sa_column=Column(JSON))
    correct_answer: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    explanation: str | None = None
    points: int = Field(default=1, ge=1)
    order_index: int = Field(default=0, index=True)


class QuizAttempt(SQLModel, table=True):
    __tablename__ = "quiz_attempts"

    id: int | None = Field(default=None, primary_key=True)
    quiz_id: int = Field(foreign_key="quizzes.id", index=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    score_percentage: int = Field(default=0, ge=0, le=100)
    passed: bool = Field(default=False, index=True)
    answers: dict = Field(default_factory=dict, sa_column=Column(JSON))
    started_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    submitted_at: datetime | None = None


class Assignment(SQLModel, table=True):
    __tablename__ = "assignments"

    id: int | None = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    module_id: int | None = Field(default=None, foreign_key="modules.id", index=True)
    lesson_id: int | None = Field(default=None, foreign_key="lessons.id", index=True)
    title: str = Field(max_length=200)
    description: str = Field(default="")
    instructions: str = Field(default="")
    submission_type: SubmissionType = Field(default=SubmissionType.MIXED)
    is_required_for_certificate: bool = Field(default=True, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))


class AssignmentSubmission(SQLModel, table=True):
    __tablename__ = "assignment_submissions"

    id: int | None = Field(default=None, primary_key=True)
    assignment_id: int = Field(foreign_key="assignments.id", index=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    text_answer: str | None = None
    link_url: str | None = Field(default=None, max_length=500)
    file_url: str | None = Field(default=None, max_length=500)
    status: AssignmentStatus = Field(default=AssignmentStatus.SUBMITTED, index=True)
    admin_feedback: str | None = None
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    reviewed_at: datetime | None = None


class Certificate(SQLModel, table=True):
    __tablename__ = "certificates"

    id: int | None = Field(default=None, primary_key=True)
    certificate_uid: str = Field(index=True, unique=True, max_length=80)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    user_name_snapshot: str = Field(max_length=160)
    course_title_snapshot: str = Field(max_length=240)
    issued_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    completion_percentage: int = Field(default=100, ge=0, le=100)
    certificate_pdf_url: str | None = Field(default=None, max_length=500)
    verification_hash: str = Field(max_length=128)
    is_revoked: bool = Field(default=False, index=True)
    revoked_reason: str | None = None


class Notification(SQLModel, table=True):
    __tablename__ = "notifications"

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    title: str = Field(max_length=160)
    message: str
    type: NotificationType = Field(default=NotificationType.INFO)
    is_read: bool = Field(default=False, index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
