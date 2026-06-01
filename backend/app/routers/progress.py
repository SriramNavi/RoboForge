from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import func, select

from app.core.dependencies import SessionDep, get_current_user
from app.models.course import Course
from app.models.lesson import Lesson
from app.models.progress import Progress
from app.models.purchase import Purchase, PurchaseStatus
from app.models.user import User
from app.schemas.progress import CourseProgressRead, DashboardProgress, LessonProgressRead
from app.services.course_service import mark_lesson_complete

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("", response_model=DashboardProgress)
def get_progress(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> DashboardProgress:
    purchased_course_ids = session.exec(
        select(Purchase.course_id).where(
            Purchase.user_id == current_user.id,
            Purchase.status == PurchaseStatus.SUCCESS,
        )
    ).all()
    published_course_ids = session.exec(select(Course.id).where(Course.is_published == True)).all()  # noqa: E712
    course_ids = sorted(set(purchased_course_ids + published_course_ids))
    courses = [course for course in (session.get(Course, course_id) for course_id in course_ids) if course]
    progress = [_course_progress(session, current_user, course) for course in courses]
    completed_lessons = session.exec(
        select(func.count(Progress.id)).where(
            Progress.user_id == current_user.id,
            Progress.completed == True,  # noqa: E712
        )
    ).one()
    return DashboardProgress(
        courses=progress,
        completed_lessons=completed_lessons,
        purchased_course_ids=list(purchased_course_ids),
    )


@router.post("/lessons/{lesson_id}/complete", response_model=LessonProgressRead)
def complete_lesson(
    lesson_id: int,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> Progress:
    return mark_lesson_complete(session, current_user, lesson_id)


@router.get("/courses/{course_id}", response_model=CourseProgressRead)
def get_course_progress(
    course_id: int,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> CourseProgressRead:
    course = session.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return _course_progress(session, current_user, course)


def _course_progress(session, user: User, course: Course) -> CourseProgressRead:
    total_lessons = session.exec(select(func.count(Lesson.id)).where(Lesson.course_id == course.id)).one()
    completed_ids = session.exec(
        select(Progress.lesson_id).where(
            Progress.user_id == user.id,
            Progress.course_id == course.id,
            Progress.completed == True,  # noqa: E712
        )
    ).all()
    completed_lessons = len(completed_ids)
    progress_percent = round((completed_lessons / total_lessons) * 100) if total_lessons else 0
    next_lesson = session.exec(
        select(Lesson)
        .where(Lesson.course_id == course.id, Lesson.id.notin_(completed_ids or [0]))
        .order_by(Lesson.module_id, Lesson.order_index)
    ).first()
    return CourseProgressRead(
        course_id=course.id,
        course_slug=course.slug,
        course_title=course.title,
        total_lessons=total_lessons,
        completed_lessons=completed_lessons,
        progress_percent=progress_percent,
        next_lesson_slug=next_lesson.slug if next_lesson else None,
    )
