from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import func, select

from app.core.dependencies import SessionDep, require_admin
from app.models.course import Course
from app.models.lesson import Lesson
from app.models.lms import AssignmentSubmission, AssignmentStatus, Certificate, Coupon, Enrollment
from app.models.module import Module
from app.models.progress import Progress
from app.models.purchase import Purchase, PurchaseStatus
from app.models.resource import Resource
from app.models.user import User, UserRole
from app.schemas.course import (
    CourseCreate,
    CourseDetail,
    CourseUpdate,
    LessonCreate,
    LessonSummary,
    LessonUpdate,
    ModuleCreate,
    ModuleRead,
    ModuleUpdate,
    ResourceCreate,
    ResourceRead,
    ResourceUpdate,
)

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/stats")
def stats(session: SessionDep) -> dict:
    users = session.exec(select(func.count(User.id))).one()
    courses = session.exec(select(func.count(Course.id))).one()
    published_courses = session.exec(select(func.count(Course.id)).where(Course.is_published == True)).one()  # noqa: E712
    pending_content = session.exec(select(func.count(Course.id)).where(Course.is_published == False)).one()  # noqa: E712
    purchases = session.exec(
        select(func.count(Purchase.id)).where(Purchase.status == PurchaseStatus.SUCCESS)
    ).one()
    revenue = session.exec(
        select(func.coalesce(func.sum(Purchase.amount_inr), 0)).where(Purchase.status == PurchaseStatus.SUCCESS)
    ).one()
    active_learners = session.exec(
        select(func.count(func.distinct(Progress.user_id))).where(Progress.completed == True)  # noqa: E712
    ).one()
    certificates_issued = session.exec(select(func.count(Certificate.id))).one()
    pending_assignments = session.exec(
        select(func.count(AssignmentSubmission.id)).where(AssignmentSubmission.status == AssignmentStatus.SUBMITTED)
    ).one()
    return {
        "users": users,
        "courses": courses,
        "published_courses": published_courses,
        "pending_content": pending_content,
        "purchases": purchases,
        "revenue_inr": revenue,
        "active_learners": active_learners,
        "certificates_issued": certificates_issued,
        "pending_assignments": pending_assignments,
    }


@router.get("/courses", response_model=list[CourseDetail])
def admin_courses(session: SessionDep) -> list[CourseDetail]:
    from app.routers.courses import _course_detail

    courses = session.exec(select(Course).order_by(Course.created_at.desc())).all()
    return [_course_detail(session, course, None) for course in courses]


@router.post("/courses", response_model=CourseDetail, status_code=status.HTTP_201_CREATED)
def create_course(payload: CourseCreate, session: SessionDep) -> CourseDetail:
    from app.routers.courses import _course_detail

    existing = session.exec(select(Course).where(Course.slug == payload.slug)).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Course slug already exists")
    course = Course(**payload.model_dump())
    session.add(course)
    session.commit()
    session.refresh(course)
    return _course_detail(session, course, None)


@router.patch("/courses/{course_id}", response_model=CourseDetail)
def update_course(course_id: int, payload: CourseUpdate, session: SessionDep) -> CourseDetail:
    from app.routers.courses import _course_detail

    course = _get_course(session, course_id)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(course, key, value)
    course.updated_at = datetime.now(UTC)
    session.add(course)
    session.commit()
    session.refresh(course)
    return _course_detail(session, course, None)


@router.delete("/courses/{course_id}")
def delete_course(course_id: int, session: SessionDep) -> dict:
    course = _get_course(session, course_id)
    for model, field in [
        (Resource, Resource.course_id),
        (Progress, Progress.course_id),
        (Purchase, Purchase.course_id),
        (Lesson, Lesson.course_id),
        (Module, Module.course_id),
    ]:
        rows = session.exec(select(model).where(field == course_id)).all()
        for row in rows:
            session.delete(row)
    session.delete(course)
    session.commit()
    return {"deleted": True}


@router.post("/courses/{course_id}/modules", response_model=ModuleRead, status_code=status.HTTP_201_CREATED)
def create_module(course_id: int, payload: ModuleCreate, session: SessionDep) -> ModuleRead:
    _get_course(session, course_id)
    module = Module(course_id=course_id, **payload.model_dump())
    session.add(module)
    session.commit()
    session.refresh(module)
    return _module_read(module, [])


@router.patch("/modules/{module_id}", response_model=ModuleRead)
def update_module(module_id: int, payload: ModuleUpdate, session: SessionDep) -> ModuleRead:
    module = _get_module(session, module_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(module, key, value)
    session.add(module)
    session.commit()
    session.refresh(module)
    lessons = session.exec(select(Lesson).where(Lesson.module_id == module.id).order_by(Lesson.order_index)).all()
    return _module_read(module, [_lesson_summary(lesson) for lesson in lessons])


@router.delete("/modules/{module_id}")
def delete_module(module_id: int, session: SessionDep) -> dict:
    module = _get_module(session, module_id)
    lesson_ids = session.exec(select(Lesson.id).where(Lesson.module_id == module.id)).all()
    for resource in session.exec(select(Resource).where(Resource.lesson_id.in_(lesson_ids or [0]))).all():
        session.delete(resource)
    for progress in session.exec(select(Progress).where(Progress.lesson_id.in_(lesson_ids or [0]))).all():
        session.delete(progress)
    for lesson in session.exec(select(Lesson).where(Lesson.module_id == module.id)).all():
        session.delete(lesson)
    session.delete(module)
    session.commit()
    return {"deleted": True}


@router.post("/modules/{module_id}/lessons", response_model=LessonSummary, status_code=status.HTTP_201_CREATED)
def create_lesson(module_id: int, payload: LessonCreate, session: SessionDep) -> LessonSummary:
    module = _get_module(session, module_id)
    existing = session.exec(
        select(Lesson).where(Lesson.course_id == module.course_id, Lesson.slug == payload.slug)
    ).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Lesson slug already exists in this course")
    lesson = Lesson(module_id=module.id, course_id=module.course_id, **payload.model_dump())
    session.add(lesson)
    session.commit()
    session.refresh(lesson)
    return _lesson_summary(lesson)


@router.patch("/lessons/{lesson_id}", response_model=LessonSummary)
def update_lesson(lesson_id: int, payload: LessonUpdate, session: SessionDep) -> LessonSummary:
    lesson = _get_lesson(session, lesson_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(lesson, key, value)
    lesson.updated_at = datetime.now(UTC)
    session.add(lesson)
    session.commit()
    session.refresh(lesson)
    return _lesson_summary(lesson)


@router.delete("/lessons/{lesson_id}")
def delete_lesson(lesson_id: int, session: SessionDep) -> dict:
    lesson = _get_lesson(session, lesson_id)
    for resource in session.exec(select(Resource).where(Resource.lesson_id == lesson.id)).all():
        session.delete(resource)
    for progress in session.exec(select(Progress).where(Progress.lesson_id == lesson.id)).all():
        session.delete(progress)
    session.delete(lesson)
    session.commit()
    return {"deleted": True}


@router.post("/resources", response_model=ResourceRead, status_code=status.HTTP_201_CREATED)
def create_resource(payload: ResourceCreate, session: SessionDep) -> ResourceRead:
    _get_course(session, payload.course_id)
    if payload.lesson_id:
        _get_lesson(session, payload.lesson_id)
    resource = Resource(**payload.model_dump())
    session.add(resource)
    session.commit()
    session.refresh(resource)
    return _resource_read(resource)


@router.patch("/resources/{resource_id}", response_model=ResourceRead)
def update_resource(resource_id: int, payload: ResourceUpdate, session: SessionDep) -> ResourceRead:
    resource = _get_resource(session, resource_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(resource, key, value)
    session.add(resource)
    session.commit()
    session.refresh(resource)
    return _resource_read(resource)


@router.delete("/resources/{resource_id}")
def delete_resource(resource_id: int, session: SessionDep) -> dict:
    resource = _get_resource(session, resource_id)
    session.delete(resource)
    session.commit()
    return {"deleted": True}


@router.get("/users")
def users(session: SessionDep) -> list[dict]:
    rows = session.exec(select(User).order_by(User.created_at.desc())).all()
    return [
        {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "created_at": user.created_at,
        }
        for user in rows
    ]


@router.patch("/users/{user_id}")
def update_user(user_id: int, payload: dict, session: SessionDep) -> dict:
    user = session.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if "name" in payload and payload["name"]:
        user.name = str(payload["name"])[:120]
    if "role" in payload and payload["role"]:
        try:
            user.role = UserRole(payload["role"])
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid role") from exc
    if "is_active" in payload:
        # Future-ready field; current user model remains backward-compatible.
        pass
    user.updated_at = datetime.now(UTC)
    session.add(user)
    session.commit()
    session.refresh(user)
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "created_at": user.created_at}


@router.get("/purchases")
def purchases(session: SessionDep) -> list[dict]:
    rows = session.exec(select(Purchase).order_by(Purchase.created_at.desc())).all()
    return [
        {
            "id": purchase.id,
            "user_id": purchase.user_id,
            "course_id": purchase.course_id,
            "amount_inr": purchase.amount_inr,
            "status": purchase.status,
            "razorpay_order_id": purchase.razorpay_order_id,
            "razorpay_payment_id": purchase.razorpay_payment_id,
            "created_at": purchase.created_at,
        }
        for purchase in rows
    ]


def _get_course(session, course_id: int) -> Course:
    course = session.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return course


def _get_module(session, module_id: int) -> Module:
    module = session.get(Module, module_id)
    if not module:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")
    return module


def _get_lesson(session, lesson_id: int) -> Lesson:
    lesson = session.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
    return lesson


def _get_resource(session, resource_id: int) -> Resource:
    resource = session.get(Resource, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
    return resource


def _module_read(module: Module, lessons: list[LessonSummary]) -> ModuleRead:
    return ModuleRead(
        id=module.id,
        course_id=module.course_id,
        title=module.title,
        description=module.description,
        order_index=module.order_index,
        lessons=lessons,
    )


def _lesson_summary(lesson: Lesson) -> LessonSummary:
    return LessonSummary(
        id=lesson.id,
        module_id=lesson.module_id,
        course_id=lesson.course_id,
        title=lesson.title,
        slug=lesson.slug,
        is_free_preview=lesson.is_free_preview,
        estimated_minutes=lesson.estimated_minutes,
        order_index=lesson.order_index,
    )


def _resource_read(resource: Resource) -> ResourceRead:
    return ResourceRead(
        id=resource.id,
        lesson_id=resource.lesson_id,
        course_id=resource.course_id,
        title=resource.title,
        file_url=resource.file_url,
        file_type=resource.file_type,
        is_premium=resource.is_premium,
        is_locked=False,
    )
