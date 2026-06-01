from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field

from app.models.lms import AssignmentStatus, CouponDiscountType, EnrollmentStatus, NotificationType, QuizQuestionType, SubmissionType


class EnrollmentRead(BaseModel):
    id: int
    user_id: int
    course_id: int
    status: EnrollmentStatus
    enrolled_at: datetime
    completed_at: datetime | None
    progress_percentage: int


class CouponCreate(BaseModel):
    code: str = Field(min_length=3, max_length=64)
    description: str = ""
    discount_type: CouponDiscountType
    discount_value: int = Field(ge=0)
    max_uses: int | None = Field(default=None, ge=1)
    starts_at: datetime | None = None
    expires_at: datetime | None = None
    is_active: bool = True


class CouponUpdate(BaseModel):
    description: str | None = None
    discount_type: CouponDiscountType | None = None
    discount_value: int | None = Field(default=None, ge=0)
    max_uses: int | None = Field(default=None, ge=1)
    starts_at: datetime | None = None
    expires_at: datetime | None = None
    is_active: bool | None = None


class CouponRead(CouponCreate):
    id: int
    used_count: int
    created_at: datetime


class CouponValidateRequest(BaseModel):
    code: str
    course_id: int


class CouponValidateResponse(BaseModel):
    valid: bool
    code: str | None = None
    discount_inr: int = 0
    final_amount_inr: int
    message: str


class QuizQuestionCreate(BaseModel):
    question_text: str
    question_type: QuizQuestionType = QuizQuestionType.SINGLE_CHOICE
    options: list[str] | None = None
    correct_answer: list[str]
    explanation: str | None = None
    points: int = Field(default=1, ge=1)
    order_index: int = 0


class QuizCreate(BaseModel):
    course_id: int
    module_id: int | None = None
    lesson_id: int | None = None
    title: str
    description: str = ""
    passing_score_percentage: int = Field(default=70, ge=0, le=100)
    max_attempts: int | None = Field(default=None, ge=1)
    is_required_for_certificate: bool = True
    questions: list[QuizQuestionCreate] = []


class QuizQuestionRead(BaseModel):
    id: int
    quiz_id: int
    question_text: str
    question_type: QuizQuestionType
    options: list[str] | None = None
    explanation: str | None = None
    points: int
    order_index: int


class QuizQuestionAdminRead(QuizQuestionRead):
    correct_answer: list[str]


class QuizRead(BaseModel):
    id: int
    course_id: int
    module_id: int | None
    lesson_id: int | None
    title: str
    description: str
    passing_score_percentage: int
    max_attempts: int | None
    is_required_for_certificate: bool
    created_at: datetime
    questions: list[QuizQuestionRead] = []


class QuizAdminRead(QuizRead):
    questions: list[QuizQuestionAdminRead] = []


class QuizSubmitRequest(BaseModel):
    answers: dict[str, Any]


class QuizAttemptRead(BaseModel):
    id: int
    quiz_id: int
    user_id: int
    score_percentage: int
    passed: bool
    answers: dict[str, Any]
    submitted_at: datetime | None
    explanations: dict[str, str] = {}


class AssignmentCreate(BaseModel):
    course_id: int
    module_id: int | None = None
    lesson_id: int | None = None
    title: str
    description: str = ""
    instructions: str = ""
    submission_type: SubmissionType = SubmissionType.MIXED
    is_required_for_certificate: bool = True


class AssignmentRead(AssignmentCreate):
    id: int
    created_at: datetime


class AssignmentSubmitRequest(BaseModel):
    text_answer: str | None = None
    link_url: str | None = Field(default=None, max_length=500)
    file_url: str | None = Field(default=None, max_length=500)


class AssignmentReviewRequest(BaseModel):
    status: AssignmentStatus
    admin_feedback: str | None = None


class AssignmentSubmissionRead(BaseModel):
    id: int
    assignment_id: int
    user_id: int
    text_answer: str | None
    link_url: str | None
    file_url: str | None
    status: AssignmentStatus
    admin_feedback: str | None
    submitted_at: datetime
    reviewed_at: datetime | None


class CertificateEligibility(BaseModel):
    eligible: bool
    course_id: int
    course_title: str
    completion_percentage: int
    completed_lessons: int
    total_lessons: int
    required_quizzes_passed: bool
    required_assignments_approved: bool
    certificate_enabled: bool = True
    reasons: list[str] = []


class CertificateRead(BaseModel):
    id: int
    certificate_uid: str
    user_id: int
    course_id: int
    user_name_snapshot: str
    course_title_snapshot: str
    issued_at: datetime
    completion_percentage: int
    certificate_pdf_url: str | None
    verification_hash: str
    is_revoked: bool
    revoked_reason: str | None
    verification_url: str | None = None


class CertificateRevokeRequest(BaseModel):
    is_revoked: bool = True
    revoked_reason: str | None = None


class NotificationRead(BaseModel):
    id: int
    title: str
    message: str
    type: NotificationType
    is_read: bool
    created_at: datetime


class WaitlistAdminRead(BaseModel):
    id: int
    email: EmailStr
    source: str
    created_at: datetime
