from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlmodel import Session, func, select

from app.models.course import Course
from app.models.lesson import Lesson
from app.models.progress import Progress
from app.models.purchase import Purchase, PurchaseStatus
from app.models.resource import Resource
from app.models.user import User, UserRole
from app.services.lms_service import ensure_enrollment, update_enrollment_progress


def has_successful_purchase(session: Session, user_id: int, course_id: int) -> bool:
    return (
        session.exec(
            select(Purchase).where(
                Purchase.user_id == user_id,
                Purchase.course_id == course_id,
                Purchase.status == PurchaseStatus.SUCCESS,
            )
        ).first()
        is not None
    )


def can_access_course_content(session: Session, user: User | None, course_id: int) -> bool:
    course = session.get(Course, course_id)
    if course and course.price_inr <= 0:
        return True
    if user is None:
        return False
    if user.role == UserRole.ADMIN:
        return True
    return has_successful_purchase(session, user.id, course_id)


def can_access_lesson(session: Session, user: User | None, lesson: Lesson) -> bool:
    if lesson.is_free_preview:
        return True
    return can_access_course_content(session, user, lesson.course_id)


def can_access_resource(session: Session, user: User | None, resource: Resource) -> bool:
    if not resource.is_premium:
        return True
    return can_access_course_content(session, user, resource.course_id)


def course_progress_percent(session: Session, user: User | None, course_id: int) -> int:
    if user is None:
        return 0
    total = session.exec(select(func.count(Lesson.id)).where(Lesson.course_id == course_id)).one()
    if total == 0:
        return 0
    completed = session.exec(
        select(func.count(Progress.id)).where(
            Progress.user_id == user.id,
            Progress.course_id == course_id,
            Progress.completed == True,  # noqa: E712
        )
    ).one()
    return round((completed / total) * 100)


def mark_lesson_complete(session: Session, user: User, lesson_id: int) -> Progress:
    lesson = session.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    if not can_access_lesson(session, user, lesson):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Purchase required for this lesson")

    existing = session.exec(
        select(Progress).where(
            Progress.user_id == user.id,
            Progress.lesson_id == lesson.id,
        )
    ).first()
    if existing:
        existing.completed = True
        existing.completed_at = existing.completed_at or datetime.now(UTC)
        session.add(existing)
        session.commit()
        session.refresh(existing)
        ensure_enrollment(session, user.id, lesson.course_id)
        update_enrollment_progress(session, user.id, lesson.course_id)
        return existing

    progress = Progress.completed_now(user_id=user.id, course_id=lesson.course_id, lesson_id=lesson.id)
    session.add(progress)
    session.commit()
    session.refresh(progress)
    ensure_enrollment(session, user.id, lesson.course_id)
    update_enrollment_progress(session, user.id, lesson.course_id)
    return progress


def get_course_or_404(session: Session, course_id: int) -> Course:
    course = session.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return course
