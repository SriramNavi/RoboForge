from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.core.dependencies import SessionDep, get_current_user, get_optional_current_user, require_admin
from app.models.course import Course
from app.models.lab import (
    Lab,
    LabAccessLevel,
    LabAttempt,
    LabChallenge,
    LabChallengeProgress,
    LabProgress,
    LabProgressStatus,
)
from app.models.user import User, UserRole
from app.schemas.lab import (
    LabAttemptCreate,
    LabAttemptRead,
    LabChallengeCreate,
    LabChallengeRead,
    LabChallengeUpdate,
    LabCreate,
    LabProgressRead,
    LabProgressSaveRequest,
    LabProgressSummary,
    LabRead,
    LabSessionRead,
    LabSessionTickRequest,
    LabUpdate,
)
from app.services.course_service import can_access_course_content

router = APIRouter(prefix="/labs", tags=["labs"])
admin_router = APIRouter(prefix="/admin", tags=["admin-labs"], dependencies=[Depends(require_admin)])


@router.get("", response_model=list[LabRead])
def list_labs(
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
    category: str | None = None,
) -> list[LabRead]:
    query = select(Lab)
    if not current_user or current_user.role != UserRole.ADMIN:
        query = query.where(Lab.is_published == True)  # noqa: E712
    if category:
        query = query.where(Lab.category == category)
    labs = session.exec(query.order_by(Lab.order_index, Lab.created_at)).all()
    return [_lab_read(session, lab, current_user) for lab in labs]


@router.get("/me/progress", response_model=list[LabProgressSummary])
def my_lab_progress(
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[LabProgressSummary]:
    rows = session.exec(
        select(LabProgress, Lab)
        .join(Lab, LabProgress.lab_id == Lab.id)
        .where(LabProgress.user_id == current_user.id)
        .order_by(LabProgress.updated_at.desc())
    ).all()
    return [
        LabProgressSummary(
            lab_id=lab.id,
            lab_slug=lab.slug,
            lab_title=lab.title,
            category=lab.category,
            access_level=lab.access_level,
            estimated_minutes=lab.estimated_minutes,
            preview_duration_seconds=lab.preview_duration_seconds,
            requires_course_unlock=lab.requires_course_unlock,
            allow_guest_preview=lab.allow_guest_preview,
            status=progress.status,
            progress_percentage=progress.progress_percentage,
            completed_at=progress.completed_at,
            updated_at=progress.updated_at,
        )
        for progress, lab in rows
    ]


@router.get("/{slug}", response_model=LabRead)
def get_lab(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> LabRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    if current_user and _can_access_lab(session, current_user, lab):
        _ensure_lab_progress(session, current_user, lab, minimum_progress=5)
    return _lab_read(session, lab, current_user)


@router.get("/{slug}/session", response_model=LabSessionRead)
def get_lab_session(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> LabSessionRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    progress = _lab_progress(session, current_user, lab)
    return _session_read(session, lab, current_user, progress)


@router.post("/{slug}/session/start", response_model=LabSessionRead)
def start_lab_session(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> LabSessionRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    progress = _ensure_preview_progress(session, current_user, lab)
    return _session_read(session, lab, current_user, progress)


@router.post("/{slug}/session/tick", response_model=LabSessionRead)
def tick_lab_session(
    slug: str,
    payload: LabSessionTickRequest,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> LabSessionRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    progress = _ensure_preview_progress(session, current_user, lab)
    if progress:
        progress.preview_seconds_used = max(progress.preview_seconds_used, payload.preview_seconds_used)
        progress.preview_expired = progress.preview_expired or payload.preview_expired
        if payload.last_state_json is not None:
            progress.last_state_json = payload.last_state_json
        progress.updated_at = datetime.now(UTC)
        session.add(progress)
        session.commit()
        session.refresh(progress)
    return _session_read(session, lab, current_user, progress)


@router.post("/{slug}/session/end", response_model=LabSessionRead)
def end_lab_session(
    slug: str,
    payload: LabSessionTickRequest,
    session: SessionDep,
    current_user: Annotated[User | None, Depends(get_optional_current_user)],
) -> LabSessionRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    progress = _ensure_preview_progress(session, current_user, lab)
    if progress:
        progress.preview_seconds_used = max(progress.preview_seconds_used, payload.preview_seconds_used)
        progress.preview_expired = progress.preview_expired or payload.preview_expired
        if payload.last_state_json is not None:
            progress.last_state_json = payload.last_state_json
        progress.updated_at = datetime.now(UTC)
        session.add(progress)
        session.commit()
        session.refresh(progress)
    return _session_read(session, lab, current_user, progress)


@router.get("/{slug}/progress", response_model=LabProgressRead)
def get_lab_progress(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> LabProgressRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    _require_lab_access(session, current_user, lab)
    progress = _ensure_lab_progress(session, current_user, lab, minimum_progress=5)
    return _progress_read(session, progress)


@router.post("/{slug}/progress", response_model=LabProgressRead)
def save_lab_progress(
    slug: str,
    payload: LabProgressSaveRequest,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> LabProgressRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    _require_lab_access(session, current_user, lab)
    progress = _ensure_lab_progress(session, current_user, lab)
    progress.progress_percentage = max(progress.progress_percentage, payload.progress_percentage)
    progress.status = payload.status or (
        LabProgressStatus.COMPLETED if progress.progress_percentage >= 100 else LabProgressStatus.IN_PROGRESS
    )
    if progress.status == LabProgressStatus.COMPLETED:
        progress.progress_percentage = 100
        progress.completed_at = progress.completed_at or datetime.now(UTC)
    progress.last_state_json = payload.last_state_json
    progress.updated_at = datetime.now(UTC)
    session.add(progress)
    _sync_challenge_progress(session, current_user, lab, payload.completed_challenge_ids)
    session.commit()
    session.refresh(progress)
    return _progress_read(session, progress)


@router.post("/{slug}/attempts", response_model=LabAttemptRead, status_code=status.HTTP_201_CREATED)
def create_lab_attempt(
    slug: str,
    payload: LabAttemptCreate,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> LabAttempt:
    lab = _get_lab_by_slug(session, slug, current_user)
    _require_lab_access(session, current_user, lab)
    attempt = LabAttempt(
        user_id=current_user.id,
        lab_id=lab.id,
        input_state_json=payload.input_state_json,
        result_state_json=payload.result_state_json,
        score=payload.score,
    )
    session.add(attempt)
    _ensure_lab_progress(session, current_user, lab)
    session.commit()
    session.refresh(attempt)
    return attempt


@router.post("/{slug}/complete", response_model=LabProgressRead)
def complete_lab(
    slug: str,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> LabProgressRead:
    lab = _get_lab_by_slug(session, slug, current_user)
    _require_lab_access(session, current_user, lab)
    progress = _ensure_lab_progress(session, current_user, lab)
    progress.status = LabProgressStatus.COMPLETED
    progress.progress_percentage = 100
    progress.completed_at = progress.completed_at or datetime.now(UTC)
    progress.updated_at = datetime.now(UTC)
    session.add(progress)
    challenge_ids = session.exec(select(LabChallenge.id).where(LabChallenge.lab_id == lab.id)).all()
    _sync_challenge_progress(session, current_user, lab, challenge_ids)
    session.commit()
    session.refresh(progress)
    return _progress_read(session, progress)


@admin_router.get("/labs", response_model=list[LabRead])
def admin_labs(session: SessionDep) -> list[LabRead]:
    labs = session.exec(select(Lab).order_by(Lab.order_index, Lab.created_at)).all()
    return [_lab_read(session, lab, None) for lab in labs]


@admin_router.post("/labs", response_model=LabRead, status_code=status.HTTP_201_CREATED)
def admin_create_lab(payload: LabCreate, session: SessionDep) -> LabRead:
    _validate_linked_course(session, payload.linked_course_id)
    existing = session.exec(select(Lab).where(Lab.slug == payload.slug)).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Lab slug already exists")
    lab = Lab(**payload.model_dump())
    session.add(lab)
    session.commit()
    session.refresh(lab)
    return _lab_read(session, lab, None)


@admin_router.patch("/labs/{lab_id}", response_model=LabRead)
def admin_update_lab(lab_id: int, payload: LabUpdate, session: SessionDep) -> LabRead:
    lab = _get_lab(session, lab_id)
    data = payload.model_dump(exclude_unset=True)
    if "linked_course_id" in data:
        _validate_linked_course(session, data["linked_course_id"])
    if "slug" in data and data["slug"] != lab.slug:
        existing = session.exec(select(Lab).where(Lab.slug == data["slug"])).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Lab slug already exists")
    for key, value in data.items():
        setattr(lab, key, value)
    lab.updated_at = datetime.now(UTC)
    session.add(lab)
    session.commit()
    session.refresh(lab)
    return _lab_read(session, lab, None)


@admin_router.delete("/labs/{lab_id}")
def admin_delete_lab(lab_id: int, session: SessionDep) -> dict:
    lab = _get_lab(session, lab_id)
    challenges = session.exec(select(LabChallenge).where(LabChallenge.lab_id == lab.id)).all()
    challenge_ids = [challenge.id for challenge in challenges if challenge.id is not None]
    if challenge_ids:
        for row in session.exec(select(LabChallengeProgress).where(LabChallengeProgress.lab_challenge_id.in_(challenge_ids))).all():
            session.delete(row)
    for model, field in [
        (LabAttempt, LabAttempt.lab_id),
        (LabProgress, LabProgress.lab_id),
        (LabChallenge, LabChallenge.lab_id),
    ]:
        for row in session.exec(select(model).where(field == lab.id)).all():
            session.delete(row)
    session.delete(lab)
    session.commit()
    return {"deleted": True}


@admin_router.post("/labs/{lab_id}/challenges", response_model=LabChallengeRead, status_code=status.HTTP_201_CREATED)
def admin_create_lab_challenge(lab_id: int, payload: LabChallengeCreate, session: SessionDep) -> LabChallengeRead:
    _get_lab(session, lab_id)
    challenge = LabChallenge(lab_id=lab_id, **payload.model_dump())
    session.add(challenge)
    session.commit()
    session.refresh(challenge)
    return _challenge_read(challenge, completed=False)


@admin_router.patch("/lab-challenges/{challenge_id}", response_model=LabChallengeRead)
def admin_update_lab_challenge(challenge_id: int, payload: LabChallengeUpdate, session: SessionDep) -> LabChallengeRead:
    challenge = _get_challenge(session, challenge_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(challenge, key, value)
    session.add(challenge)
    session.commit()
    session.refresh(challenge)
    return _challenge_read(challenge, completed=False)


@admin_router.delete("/lab-challenges/{challenge_id}")
def admin_delete_lab_challenge(challenge_id: int, session: SessionDep) -> dict:
    challenge = _get_challenge(session, challenge_id)
    for row in session.exec(
        select(LabChallengeProgress).where(LabChallengeProgress.lab_challenge_id == challenge.id)
    ).all():
        session.delete(row)
    session.delete(challenge)
    session.commit()
    return {"deleted": True}


def _get_lab(session: Session, lab_id: int) -> Lab:
    lab = session.get(Lab, lab_id)
    if not lab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    return lab


def _get_challenge(session: Session, challenge_id: int) -> LabChallenge:
    challenge = session.get(LabChallenge, challenge_id)
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab challenge not found")
    return challenge


def _get_lab_by_slug(session: Session, slug: str, user: User | None) -> Lab:
    lab = session.exec(select(Lab).where(Lab.slug == slug)).first()
    if not lab or (not lab.is_published and (not user or user.role != UserRole.ADMIN)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lab not found")
    return lab


def _validate_linked_course(session: Session, course_id: int | None) -> None:
    if course_id is None:
        return
    if not session.get(Course, course_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Linked course not found")


def _can_access_lab(session: Session, user: User | None, lab: Lab) -> bool:
    if not lab.requires_course_unlock:
        return True
    if user is None:
        return False
    if user.role == UserRole.ADMIN:
        return True
    if lab.linked_course_id is None:
        return False
    return can_access_course_content(session, user, lab.linked_course_id)


def _require_lab_access(session: Session, user: User, lab: Lab) -> None:
    if _can_access_lab(session, user, lab):
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={
            "message": "This interactive lab is locked.",
            "access_level": lab.access_level,
            "linked_course_id": lab.linked_course_id,
        },
    )


def _ensure_lab_progress(
    session: Session,
    user: User,
    lab: Lab,
    minimum_progress: int = 1,
) -> LabProgress:
    progress = session.exec(
        select(LabProgress).where(LabProgress.user_id == user.id, LabProgress.lab_id == lab.id)
    ).first()
    if progress:
        if progress.status == LabProgressStatus.NOT_STARTED:
            progress.status = LabProgressStatus.IN_PROGRESS
        progress.progress_percentage = max(progress.progress_percentage, minimum_progress)
        progress.updated_at = datetime.now(UTC)
        session.add(progress)
        session.commit()
        session.refresh(progress)
        return progress

    progress = LabProgress(
        user_id=user.id,
        lab_id=lab.id,
        status=LabProgressStatus.IN_PROGRESS,
        progress_percentage=minimum_progress,
    )
    session.add(progress)
    session.commit()
    session.refresh(progress)
    return progress


def _ensure_preview_progress(session: Session, user: User | None, lab: Lab) -> LabProgress | None:
    if not user:
        return None
    progress = session.exec(
        select(LabProgress).where(LabProgress.user_id == user.id, LabProgress.lab_id == lab.id)
    ).first()
    if progress:
        return progress
    progress = LabProgress(
        user_id=user.id,
        lab_id=lab.id,
        status=LabProgressStatus.NOT_STARTED,
        progress_percentage=0,
    )
    session.add(progress)
    session.commit()
    session.refresh(progress)
    return progress


def _sync_challenge_progress(session: Session, user: User, lab: Lab, completed_challenge_ids: list[int]) -> None:
    if not completed_challenge_ids:
        return
    valid_ids = set(
        session.exec(
            select(LabChallenge.id).where(
                LabChallenge.lab_id == lab.id,
                LabChallenge.id.in_(completed_challenge_ids),
            )
        ).all()
    )
    for challenge_id in valid_ids:
        row = session.exec(
            select(LabChallengeProgress).where(
                LabChallengeProgress.user_id == user.id,
                LabChallengeProgress.lab_challenge_id == challenge_id,
            )
        ).first()
        if row:
            row.completed = True
            row.completed_at = row.completed_at or datetime.now(UTC)
            session.add(row)
            continue
        session.add(
            LabChallengeProgress(
                user_id=user.id,
                lab_challenge_id=challenge_id,
                completed=True,
                completed_at=datetime.now(UTC),
            )
        )


def _completed_challenge_ids(session: Session, user: User | None, lab: Lab) -> set[int]:
    if not user:
        return set()
    challenge_ids = session.exec(select(LabChallenge.id).where(LabChallenge.lab_id == lab.id)).all()
    if not challenge_ids:
        return set()
    return set(
        session.exec(
            select(LabChallengeProgress.lab_challenge_id).where(
                LabChallengeProgress.user_id == user.id,
                LabChallengeProgress.lab_challenge_id.in_(challenge_ids),
                LabChallengeProgress.completed == True,  # noqa: E712
            )
        ).all()
    )


def _lab_progress(session: Session, user: User | None, lab: Lab) -> LabProgress | None:
    if not user:
        return None
    return session.exec(
        select(LabProgress).where(LabProgress.user_id == user.id, LabProgress.lab_id == lab.id)
    ).first()


def _lab_read(session: Session, lab: Lab, user: User | None) -> LabRead:
    course = session.get(Course, lab.linked_course_id) if lab.linked_course_id else None
    progress = _lab_progress(session, user, lab)
    completed_ids = _completed_challenge_ids(session, user, lab)
    challenges = session.exec(
        select(LabChallenge).where(LabChallenge.lab_id == lab.id).order_by(LabChallenge.order_index)
    ).all()
    is_locked = not _can_access_lab(session, user, lab)
    access_message = None
    if is_locked and lab.requires_course_unlock:
        access_message = "Preview available. Unlock the related course for unlimited lab access."
    return LabRead(
        **lab.model_dump(),
        linked_course_slug=course.slug if course else None,
        linked_course_title=course.title if course else None,
        is_locked=is_locked,
        access_message=access_message,
        progress_percentage=progress.progress_percentage if progress else 0,
        progress_status=progress.status if progress else LabProgressStatus.NOT_STARTED,
        challenges=[_challenge_read(challenge, challenge.id in completed_ids) for challenge in challenges],
    )


def _progress_read(session: Session, progress: LabProgress) -> LabProgressRead:
    challenge_ids = session.exec(select(LabChallenge.id).where(LabChallenge.lab_id == progress.lab_id)).all()
    completed_ids = []
    if challenge_ids:
        completed_ids = session.exec(
            select(LabChallengeProgress.lab_challenge_id).where(
                LabChallengeProgress.user_id == progress.user_id,
                LabChallengeProgress.lab_challenge_id.in_(challenge_ids),
                LabChallengeProgress.completed == True,  # noqa: E712
            )
        ).all()
    return LabProgressRead(**progress.model_dump(), completed_challenge_ids=completed_ids)


def _session_read(session: Session, lab: Lab, user: User | None, progress: LabProgress | None) -> LabSessionRead:
    has_full_access = _can_access_lab(session, user, lab)
    can_preview = lab.allow_guest_preview and not has_full_access
    access_message = None
    if not has_full_access and not can_preview:
        access_message = "Unlock the related course to use this lab."
    elif not has_full_access:
        access_message = "Timed preview available. Unlock the course for unlimited access."
    return LabSessionRead(
        lab_slug=lab.slug,
        has_full_access=has_full_access,
        can_preview=can_preview,
        preview_duration_seconds=lab.preview_duration_seconds,
        preview_seconds_used=progress.preview_seconds_used if progress else 0,
        preview_expired=progress.preview_expired if progress else False,
        last_state_json=progress.last_state_json if progress else None,
        access_message=access_message,
    )


def _challenge_read(challenge: LabChallenge, completed: bool) -> LabChallengeRead:
    return LabChallengeRead(**challenge.model_dump(), completed=completed)
