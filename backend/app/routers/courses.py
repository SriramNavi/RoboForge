from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, func, select

from app.core.dependencies import SessionDep, get_optional_current_user
from app.models.course import Course
from app.models.lesson import Lesson
from app.models.module import Module
from app.models.progress import Progress
from app.models.resource import Resource
from app.models.user import User, UserRole
from app.schemas.course import CourseDetail, CourseListItem, LessonSummary, ModuleRead, ResourceRead
from app.schemas.lesson import LessonRead
from app.services.course_service import (
    can_access_lesson,
    can_access_resource,
    course_progress_percent,
    has_successful_purchase,
)
from app.services.storage_service import StorageService

router = APIRouter(prefix="/courses", tags=["courses"])


@router.get("", response_model=list[CourseListItem])
def list_courses(
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
    level: str | None = None,
    domain: str | None = None,
) -> list[CourseListItem]:
    query = select(Course)
    if not current_user or current_user.role != UserRole.ADMIN:
        query = query.where(Course.is_published == True)  # noqa: E712
    if level:
        query = query.where(Course.level == level)
    if domain:
        query = query.where(Course.domain == domain)
    courses = session.exec(query.order_by(Course.created_at.desc())).all()
    return [_course_list_item(session, course, current_user) for course in courses]


@router.get("/{slug}", response_model=CourseDetail)
def get_course(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> CourseDetail:
    course = _get_course_by_slug(session, slug, current_user)
    return _course_detail(session, course, current_user)


@router.get("/{slug}/modules", response_model=list[ModuleRead])
def get_course_modules(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> list[ModuleRead]:
    course = _get_course_by_slug(session, slug, current_user)
    return _modules_for_course(session, course, current_user)


@router.get("/{slug}/curriculum", response_model=list[ModuleRead])
def get_course_curriculum(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> list[ModuleRead]:
    course = _get_course_by_slug(session, slug, current_user)
    return _modules_for_course(session, course, current_user)


@router.get("/{slug}/lessons/{lesson_slug}", response_model=LessonRead)
def get_lesson(
    slug: str,
    lesson_slug: str,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> LessonRead:
    course = _get_course_by_slug(session, slug, current_user)
    lesson = session.exec(
        select(Lesson).where(Lesson.course_id == course.id, Lesson.slug == lesson_slug)
    ).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    if not can_access_lesson(session, current_user, lesson):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": "This lesson is part of the paid course.",
                "course_id": course.id,
                "course_slug": course.slug,
                "course_title": course.title,
                "price_inr": course.price_inr,
            },
        )

    lessons = session.exec(
        select(Lesson).where(Lesson.course_id == course.id).order_by(Lesson.module_id, Lesson.order_index)
    ).all()
    index = next((idx for idx, item in enumerate(lessons) if item.id == lesson.id), -1)
    previous_lesson_slug = lessons[index - 1].slug if index > 0 else None
    next_lesson_slug = lessons[index + 1].slug if index >= 0 and index < len(lessons) - 1 else None
    completed = _is_completed(session, current_user, lesson.id)
    resources = session.exec(select(Resource).where(Resource.lesson_id == lesson.id)).all()

    return LessonRead(
        id=lesson.id,
        module_id=lesson.module_id,
        course_id=lesson.course_id,
        course_slug=course.slug,
        title=lesson.title,
        slug=lesson.slug,
        content=lesson.content,
        video_url=lesson.video_url,
        is_free_preview=lesson.is_free_preview,
        order_index=lesson.order_index,
        estimated_minutes=lesson.estimated_minutes,
        completed=completed,
        resources=[_resource_read(session, resource, current_user) for resource in resources],
        previous_lesson_slug=previous_lesson_slug,
        next_lesson_slug=next_lesson_slug,
    )


@router.get("/resources/{resource_id}/download")
def download_resource(
    resource_id: int,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
):
    resource = session.get(Resource, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    if not can_access_resource(session, current_user, resource):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Purchase required for this resource")
    return StorageService().file_response(resource.file_url, download_name=resource.title)


def _get_course_by_slug(session: Session, slug: str, user: User | None) -> Course:
    course = session.exec(select(Course).where(Course.slug == slug)).first()
    if not course or (not course.is_published and (not user or user.role != UserRole.ADMIN)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return course


def _course_list_item(session: Session, course: Course, user: User | None) -> CourseListItem:
    modules_count = session.exec(select(func.count(Module.id)).where(Module.course_id == course.id)).one()
    lessons_count = session.exec(select(func.count(Lesson.id)).where(Lesson.course_id == course.id)).one()
    purchased = bool(user and (user.role == UserRole.ADMIN or has_successful_purchase(session, user.id, course.id)))
    return CourseListItem(
        id=course.id,
        title=course.title,
        slug=course.slug,
        subtitle=course.subtitle,
        description=course.description,
        level=course.level,
        domain=course.domain,
        price_inr=course.price_inr,
        is_published=course.is_published,
        thumbnail_url=course.thumbnail_url,
        duration_text=course.duration_text,
        modules_count=modules_count,
        lessons_count=lessons_count,
        progress_percent=course_progress_percent(session, user, course.id),
        purchased=purchased,
    )


def _course_detail(session: Session, course: Course, user: User | None) -> CourseDetail:
    base = _course_list_item(session, course, user)
    course_resources = session.exec(select(Resource).where(Resource.course_id == course.id, Resource.lesson_id == None)).all()  # noqa: E711
    return CourseDetail(
        **base.model_dump(),
        created_at=course.created_at,
        updated_at=course.updated_at,
        modules=_modules_for_course(session, course, user),
        resources=[_resource_read(session, resource, user) for resource in course_resources],
        what_you_will_build=[
            "A working 2-DOF robot arm with base and elbow movement",
            "Servo-driven motion control from Python commands",
            "A practical kinematics model for target positioning",
            "A debugging workflow for wiring, torque, and motion errors",
        ],
        tools_required=[
            "Laptop with Python 3",
            "Arduino-compatible microcontroller",
            "Servo motors and external power supply",
            "CAD viewer or Fusion 360/FreeCAD",
            "Basic hand tools for assembly",
        ],
        prerequisites=[
            "No prior robotics experience required",
            "Basic comfort using a computer",
            "Willingness to assemble, test, and debug hardware",
        ],
    )


def _modules_for_course(session: Session, course: Course, user: User | None) -> list[ModuleRead]:
    modules = session.exec(
        select(Module).where(Module.course_id == course.id).order_by(Module.order_index)
    ).all()
    result: list[ModuleRead] = []
    for module in modules:
        lessons = session.exec(
            select(Lesson).where(Lesson.module_id == module.id).order_by(Lesson.order_index)
        ).all()
        result.append(
            ModuleRead(
                id=module.id,
                course_id=module.course_id,
                title=module.title,
                description=module.description,
                order_index=module.order_index,
                lessons=[
                    LessonSummary(
                        id=lesson.id,
                        module_id=lesson.module_id,
                        course_id=lesson.course_id,
                        title=lesson.title,
                        slug=lesson.slug,
                        is_free_preview=lesson.is_free_preview,
                        estimated_minutes=lesson.estimated_minutes,
                        order_index=lesson.order_index,
                        is_locked=not can_access_lesson(session, user, lesson),
                        completed=_is_completed(session, user, lesson.id),
                    )
                    for lesson in lessons
                ],
            )
        )
    return result


def _resource_read(session: Session, resource: Resource, user: User | None) -> ResourceRead:
    is_locked = not can_access_resource(session, user, resource)
    return ResourceRead(
        id=resource.id,
        lesson_id=resource.lesson_id,
        course_id=resource.course_id,
        title=resource.title,
        file_url=f"/courses/resources/{resource.id}/download",
        file_type=resource.file_type,
        is_premium=resource.is_premium,
        is_locked=is_locked,
    )


def _is_completed(session: Session, user: User | None, lesson_id: int) -> bool:
    if not user:
        return False
    return (
        session.exec(
            select(Progress).where(
                Progress.user_id == user.id,
                Progress.lesson_id == lesson_id,
                Progress.completed == True,  # noqa: E712
            )
        ).first()
        is not None
    )
