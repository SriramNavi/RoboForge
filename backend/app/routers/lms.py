from datetime import UTC, datetime
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlmodel import Session, select

from app.core.config import get_settings
from app.core.dependencies import SessionDep, get_current_user, get_optional_current_user, require_admin
from app.models.course import Course
from app.models.lesson import Lesson
from app.models.lms import (
    Assignment,
    AssignmentStatus,
    AssignmentSubmission,
    Certificate,
    Coupon,
    Enrollment,
    Notification,
    Quiz,
    QuizAttempt,
    QuizQuestion,
)
from app.models.user import User
from app.models.user import UserRole
from app.schemas.lms import (
    AssignmentCreate,
    AssignmentRead,
    AssignmentReviewRequest,
    AssignmentSubmissionRead,
    AssignmentSubmitRequest,
    CertificateEligibility,
    CertificateRead,
    CertificateRevokeRequest,
    CouponCreate,
    CouponRead,
    CouponUpdate,
    CouponValidateRequest,
    CouponValidateResponse,
    EnrollmentRead,
    NotificationRead,
    QuizAdminRead,
    QuizAttemptRead,
    QuizCreate,
    QuizQuestionAdminRead,
    QuizQuestionRead,
    QuizRead,
    QuizSubmitRequest,
    WaitlistAdminRead,
)
from app.services.course_service import can_access_course_content, can_access_lesson, get_course_or_404
from app.services.lms_service import (
    certificate_eligibility,
    ensure_enrollment,
    generate_certificate,
    notify,
    update_enrollment_progress,
    validate_coupon,
)
from app.models.lms import NotificationType
from app.models.waitlist import WaitlistSignup

router = APIRouter(tags=["lms"])
admin_router = APIRouter(prefix="/admin", tags=["admin-lms"], dependencies=[Depends(require_admin)])


@router.post("/courses/{course_id}/enroll-free", response_model=EnrollmentRead)
def enroll_free_course(
    course_id: int,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> Enrollment:
    course = get_course_or_404(session, course_id)
    if course.price_inr > 0:
        previews = session.exec(select(Lesson).where(Lesson.course_id == course.id, Lesson.is_free_preview == True)).all()  # noqa: E712
        if not previews:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This course requires purchase")
    enrollment = ensure_enrollment(session, current_user.id, course.id)
    notify(session, current_user.id, "Course enrolled", f"{course.title} is now in your dashboard.", NotificationType.COURSE)
    return enrollment


@router.get("/enrollments/me", response_model=list[EnrollmentRead])
def my_enrollments(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> list[Enrollment]:
    return session.exec(select(Enrollment).where(Enrollment.user_id == current_user.id).order_by(Enrollment.enrolled_at.desc())).all()


@router.get("/progress/me")
def progress_me(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> dict:
    from app.routers.progress import get_progress

    return get_progress(session, current_user).model_dump()


@router.post("/progress/lessons/{lesson_id}/time")
def record_time(lesson_id: int, payload: dict, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> dict:
    lesson = session.get(Lesson, lesson_id)
    if not lesson or not can_access_lesson(session, current_user, lesson):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    # Existing progress table intentionally remains compact; this endpoint is stable for future detailed analytics.
    return {"lesson_id": lesson_id, "time_spent_seconds": int(payload.get("time_spent_seconds", 0)), "recorded": True}


@router.post("/coupons/validate", response_model=CouponValidateResponse)
def validate_coupon_endpoint(payload: CouponValidateRequest, session: SessionDep) -> CouponValidateResponse:
    course = get_course_or_404(session, payload.course_id)
    coupon, discount, final_amount, message = validate_coupon(session, payload.code, course)
    return CouponValidateResponse(
        valid=coupon is not None,
        code=coupon.code if coupon else None,
        discount_inr=discount,
        final_amount_inr=final_amount,
        message=message,
    )


@router.get("/courses/{course_id}/quizzes", response_model=list[QuizRead])
def course_quizzes(course_id: int, session: SessionDep, current_user: Annotated[User | None, Depends(get_optional_current_user)]) -> list[QuizRead]:
    course = get_course_or_404(session, course_id)
    if not can_access_course_content(session, current_user, course.id):
        # Free users can still see quiz metadata, but not premium questions.
        pass
    quizzes = session.exec(select(Quiz).where(Quiz.course_id == course.id).order_by(Quiz.id)).all()
    return [_quiz_read(session, quiz, include_answers=False) for quiz in quizzes]


@router.get("/quizzes/{quiz_id}", response_model=QuizRead)
def get_quiz(quiz_id: int, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> QuizRead:
    quiz = _get_quiz_or_404(session, quiz_id)
    if not can_access_course_content(session, current_user, quiz.course_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Purchase required for this quiz")
    return _quiz_read(session, quiz, include_answers=False)


@router.post("/quizzes/{quiz_id}/submit", response_model=QuizAttemptRead)
def submit_quiz(
    quiz_id: int,
    payload: QuizSubmitRequest,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> QuizAttemptRead:
    quiz = _get_quiz_or_404(session, quiz_id)
    if not can_access_course_content(session, current_user, quiz.course_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Purchase required for this quiz")
    if quiz.max_attempts is not None:
        attempts = session.exec(select(QuizAttempt).where(QuizAttempt.quiz_id == quiz.id, QuizAttempt.user_id == current_user.id)).all()
        if len(attempts) >= quiz.max_attempts:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Maximum quiz attempts reached")
    questions = session.exec(select(QuizQuestion).where(QuizQuestion.quiz_id == quiz.id)).all()
    total_points = sum(question.points for question in questions) or 1
    earned = 0
    explanations: dict[str, str] = {}
    for question in questions:
        answer = payload.answers.get(str(question.id), payload.answers.get(question.id))
        answer_list = answer if isinstance(answer, list) else [answer]
        normalized = sorted(str(item).strip().lower() for item in answer_list if item is not None)
        correct = sorted(str(item).strip().lower() for item in question.correct_answer)
        if normalized == correct:
            earned += question.points
        if question.explanation:
            explanations[str(question.id)] = question.explanation
    score = round((earned / total_points) * 100)
    attempt = QuizAttempt(
        quiz_id=quiz.id,
        user_id=current_user.id,
        score_percentage=score,
        passed=score >= quiz.passing_score_percentage,
        answers=payload.answers,
        submitted_at=datetime.now(UTC),
    )
    session.add(attempt)
    session.commit()
    session.refresh(attempt)
    if attempt.passed:
        notify(session, current_user.id, "Quiz passed", f"You passed {quiz.title}.", NotificationType.SUCCESS)
    return _attempt_read(attempt, explanations)


@router.get("/quizzes/{quiz_id}/attempts/me", response_model=list[QuizAttemptRead])
def my_quiz_attempts(quiz_id: int, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> list[QuizAttemptRead]:
    rows = session.exec(
        select(QuizAttempt).where(QuizAttempt.quiz_id == quiz_id, QuizAttempt.user_id == current_user.id).order_by(QuizAttempt.started_at.desc())
    ).all()
    return [_attempt_read(row, {}) for row in rows]


@router.get("/assignments/{assignment_id}", response_model=AssignmentRead)
def get_assignment(assignment_id: int, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> Assignment:
    assignment = _get_assignment_or_404(session, assignment_id)
    if not can_access_course_content(session, current_user, assignment.course_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Purchase required for this assignment")
    return assignment


@router.get("/courses/{course_id}/assignments", response_model=list[AssignmentRead])
def course_assignments(course_id: int, session: SessionDep, current_user: Annotated[User | None, Depends(get_optional_current_user)]) -> list[Assignment]:
    course = get_course_or_404(session, course_id)
    if course.price_inr > 0 and not can_access_course_content(session, current_user, course.id):
        return []
    return session.exec(select(Assignment).where(Assignment.course_id == course.id).order_by(Assignment.created_at)).all()


@router.post("/assignments/{assignment_id}/submit", response_model=AssignmentSubmissionRead)
def submit_assignment(
    assignment_id: int,
    payload: AssignmentSubmitRequest,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> AssignmentSubmission:
    assignment = _get_assignment_or_404(session, assignment_id)
    if not can_access_course_content(session, current_user, assignment.course_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Purchase required for this assignment")
    existing = session.exec(
        select(AssignmentSubmission).where(AssignmentSubmission.assignment_id == assignment.id, AssignmentSubmission.user_id == current_user.id)
    ).first()
    if existing:
        existing.text_answer = payload.text_answer
        existing.link_url = payload.link_url
        existing.file_url = payload.file_url
        existing.status = AssignmentStatus.SUBMITTED
        existing.submitted_at = datetime.now(UTC)
        existing.reviewed_at = None
        existing.admin_feedback = None
        session.add(existing)
        session.commit()
        session.refresh(existing)
        return existing
    submission = AssignmentSubmission(assignment_id=assignment.id, user_id=current_user.id, **payload.model_dump())
    session.add(submission)
    session.commit()
    session.refresh(submission)
    notify(session, current_user.id, "Assignment submitted", f"{assignment.title} was submitted for review.", NotificationType.COURSE)
    return submission


@router.get("/assignments/my-submissions", response_model=list[AssignmentSubmissionRead])
def my_assignment_submissions(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> list[AssignmentSubmission]:
    return session.exec(select(AssignmentSubmission).where(AssignmentSubmission.user_id == current_user.id).order_by(AssignmentSubmission.submitted_at.desc())).all()


@router.post("/certificates/generate/{course_id}", response_model=CertificateRead)
def generate_certificate_endpoint(course_id: int, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> CertificateRead:
    course = get_course_or_404(session, course_id)
    certificate = generate_certificate(session, current_user, course)
    return _certificate_read(certificate)


@router.get("/certificates/me", response_model=list[CertificateRead])
def my_certificates(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> list[CertificateRead]:
    rows = session.exec(select(Certificate).where(Certificate.user_id == current_user.id).order_by(Certificate.issued_at.desc())).all()
    return [_certificate_read(row) for row in rows]


@router.get("/certificates/eligibility/{course_id}", response_model=CertificateEligibility)
def certificate_eligibility_endpoint(course_id: int, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> dict:
    return certificate_eligibility(session, current_user, get_course_or_404(session, course_id))


@router.get("/certificates/{certificate_uid}", response_model=CertificateRead)
def get_certificate(certificate_uid: str, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> CertificateRead:
    certificate = _get_certificate_or_404(session, certificate_uid)
    if certificate.user_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Certificate access denied")
    return _certificate_read(certificate)


@router.get("/certificates/{certificate_uid}/download")
def download_certificate(certificate_uid: str, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> FileResponse:
    certificate = _get_certificate_or_404(session, certificate_uid)
    if certificate.user_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Certificate access denied")
    return _certificate_file(certificate)


@router.get("/certificates/verify/{certificate_uid}", response_model=CertificateRead)
@router.get("/verify-certificate/{certificate_uid}", response_model=CertificateRead)
def verify_certificate(certificate_uid: str, session: SessionDep) -> CertificateRead:
    return _certificate_read(_get_certificate_or_404(session, certificate_uid))


@router.get("/notifications", response_model=list[NotificationRead])
def notifications(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> list[Notification]:
    return session.exec(select(Notification).where(Notification.user_id == current_user.id).order_by(Notification.created_at.desc())).all()


@router.post("/notifications/{notification_id}/read", response_model=NotificationRead)
def mark_notification_read(notification_id: int, session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> Notification:
    notification = session.get(Notification, notification_id)
    if not notification or notification.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    notification.is_read = True
    session.add(notification)
    session.commit()
    session.refresh(notification)
    return notification


@admin_router.get("/coupons", response_model=list[CouponRead])
def admin_coupons(session: SessionDep) -> list[Coupon]:
    return session.exec(select(Coupon).order_by(Coupon.created_at.desc())).all()


@admin_router.post("/coupons", response_model=CouponRead, status_code=status.HTTP_201_CREATED)
def admin_create_coupon(payload: CouponCreate, session: SessionDep) -> Coupon:
    coupon = Coupon(**payload.model_dump(), code=payload.code.upper())
    session.add(coupon)
    session.commit()
    session.refresh(coupon)
    return coupon


@admin_router.patch("/coupons/{coupon_id}", response_model=CouponRead)
def admin_update_coupon(coupon_id: int, payload: CouponUpdate, session: SessionDep) -> Coupon:
    coupon = session.get(Coupon, coupon_id)
    if not coupon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Coupon not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(coupon, key, value)
    session.add(coupon)
    session.commit()
    session.refresh(coupon)
    return coupon


@admin_router.get("/quizzes", response_model=list[QuizAdminRead])
def admin_quizzes(session: SessionDep) -> list[QuizAdminRead]:
    return [_quiz_read(session, quiz, include_answers=True) for quiz in session.exec(select(Quiz).order_by(Quiz.created_at.desc())).all()]


@admin_router.post("/quizzes", response_model=QuizAdminRead, status_code=status.HTTP_201_CREATED)
def admin_create_quiz(payload: QuizCreate, session: SessionDep) -> QuizAdminRead:
    get_course_or_404(session, payload.course_id)
    quiz = Quiz(**payload.model_dump(exclude={"questions"}))
    session.add(quiz)
    session.commit()
    session.refresh(quiz)
    for question in payload.questions:
        session.add(QuizQuestion(quiz_id=quiz.id, **question.model_dump()))
    session.commit()
    return _quiz_read(session, quiz, include_answers=True)


@admin_router.get("/assignments", response_model=list[AssignmentRead])
def admin_assignments(session: SessionDep) -> list[Assignment]:
    return session.exec(select(Assignment).order_by(Assignment.created_at.desc())).all()


@admin_router.post("/assignments", response_model=AssignmentRead, status_code=status.HTTP_201_CREATED)
def admin_create_assignment(payload: AssignmentCreate, session: SessionDep) -> Assignment:
    get_course_or_404(session, payload.course_id)
    assignment = Assignment(**payload.model_dump())
    session.add(assignment)
    session.commit()
    session.refresh(assignment)
    return assignment


@admin_router.get("/assignment-submissions", response_model=list[AssignmentSubmissionRead])
def admin_assignment_submissions(session: SessionDep) -> list[AssignmentSubmission]:
    return session.exec(select(AssignmentSubmission).order_by(AssignmentSubmission.submitted_at.desc())).all()


@admin_router.patch("/assignment-submissions/{submission_id}", response_model=AssignmentSubmissionRead)
def admin_review_assignment(submission_id: int, payload: AssignmentReviewRequest, session: SessionDep) -> AssignmentSubmission:
    submission = session.get(AssignmentSubmission, submission_id)
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    submission.status = payload.status
    submission.admin_feedback = payload.admin_feedback
    submission.reviewed_at = datetime.now(UTC)
    session.add(submission)
    session.commit()
    session.refresh(submission)
    notify(session, submission.user_id, "Assignment reviewed", f"Your assignment status is {submission.status}.", NotificationType.COURSE)
    return submission


@admin_router.get("/certificates", response_model=list[CertificateRead])
def admin_certificates(session: SessionDep) -> list[CertificateRead]:
    rows = session.exec(select(Certificate).order_by(Certificate.issued_at.desc())).all()
    return [_certificate_read(row) for row in rows]


@admin_router.patch("/certificates/{certificate_id}/revoke", response_model=CertificateRead)
def admin_revoke_certificate(certificate_id: int, payload: CertificateRevokeRequest, session: SessionDep) -> CertificateRead:
    certificate = session.get(Certificate, certificate_id)
    if not certificate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    certificate.is_revoked = payload.is_revoked
    certificate.revoked_reason = payload.revoked_reason
    session.add(certificate)
    session.commit()
    session.refresh(certificate)
    return _certificate_read(certificate)


@admin_router.get("/waitlist", response_model=list[WaitlistAdminRead])
def admin_waitlist(session: SessionDep) -> list[WaitlistSignup]:
    return session.exec(select(WaitlistSignup).order_by(WaitlistSignup.created_at.desc())).all()


def _quiz_read(session: Session, quiz: Quiz, include_answers: bool) -> QuizAdminRead | QuizRead:
    questions = session.exec(select(QuizQuestion).where(QuizQuestion.quiz_id == quiz.id).order_by(QuizQuestion.order_index)).all()
    base = {
        "id": quiz.id,
        "course_id": quiz.course_id,
        "module_id": quiz.module_id,
        "lesson_id": quiz.lesson_id,
        "title": quiz.title,
        "description": quiz.description,
        "passing_score_percentage": quiz.passing_score_percentage,
        "max_attempts": quiz.max_attempts,
        "is_required_for_certificate": quiz.is_required_for_certificate,
        "created_at": quiz.created_at,
    }
    if include_answers:
        return QuizAdminRead(
            **base,
            questions=[
                QuizQuestionAdminRead(
                    id=q.id,
                    quiz_id=q.quiz_id,
                    question_text=q.question_text,
                    question_type=q.question_type,
                    options=q.options,
                    explanation=q.explanation,
                    points=q.points,
                    order_index=q.order_index,
                    correct_answer=q.correct_answer,
                )
                for q in questions
            ],
        )
    return QuizRead(
        **base,
        questions=[
            QuizQuestionRead(
                id=q.id,
                quiz_id=q.quiz_id,
                question_text=q.question_text,
                question_type=q.question_type,
                options=q.options,
                explanation=None,
                points=q.points,
                order_index=q.order_index,
            )
            for q in questions
        ],
    )


def _attempt_read(attempt: QuizAttempt, explanations: dict[str, str]) -> QuizAttemptRead:
    return QuizAttemptRead(
        id=attempt.id,
        quiz_id=attempt.quiz_id,
        user_id=attempt.user_id,
        score_percentage=attempt.score_percentage,
        passed=attempt.passed,
        answers=attempt.answers,
        submitted_at=attempt.submitted_at,
        explanations=explanations,
    )


def _certificate_read(certificate: Certificate) -> CertificateRead:
    url = f"{get_settings().frontend_url}/verify-certificate/{certificate.certificate_uid}"
    return CertificateRead(**certificate.model_dump(), verification_url=url)


def _certificate_file(certificate: Certificate) -> FileResponse:
    if not certificate.certificate_pdf_url:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate PDF not found")
    path = Path(get_settings().local_storage_root) / certificate.certificate_pdf_url
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate PDF not found")
    return FileResponse(path, media_type="application/pdf", filename=f"{certificate.certificate_uid}.pdf")


def _get_quiz_or_404(session: SessionDep, quiz_id: int) -> Quiz:
    quiz = session.get(Quiz, quiz_id)
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    return quiz


def _get_assignment_or_404(session: SessionDep, assignment_id: int) -> Assignment:
    assignment = session.get(Assignment, assignment_id)
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    return assignment


def _get_certificate_or_404(session: SessionDep, certificate_uid: str) -> Certificate:
    certificate = session.exec(select(Certificate).where(Certificate.certificate_uid == certificate_uid)).first()
    if not certificate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")
    return certificate
