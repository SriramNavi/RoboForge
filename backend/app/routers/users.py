from typing import Annotated

from fastapi import APIRouter, Depends
from sqlmodel import func, select

from app.core.dependencies import SessionDep, get_current_user
from app.models.progress import Progress
from app.models.purchase import Purchase, PurchaseStatus
from app.models.user import User
from app.schemas.user import UserUpdate, UserWithStats
from app.services.auth_service import AuthService

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserWithStats)
def get_me(session: SessionDep, current_user: Annotated[User, Depends(get_current_user)]) -> UserWithStats:
    purchases_count = session.exec(
        select(func.count(Purchase.id)).where(
            Purchase.user_id == current_user.id,
            Purchase.status == PurchaseStatus.SUCCESS,
        )
    ).one()
    completed_lessons = session.exec(
        select(func.count(Progress.id)).where(
            Progress.user_id == current_user.id,
            Progress.completed == True,  # noqa: E712
        )
    ).one()
    return UserWithStats(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        role=current_user.role,
        created_at=current_user.created_at,
        purchases_count=purchases_count,
        completed_lessons=completed_lessons,
    )


@router.patch("/me", response_model=UserWithStats)
def update_me(
    payload: UserUpdate,
    session: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> UserWithStats:
    user = AuthService.update_name(session, current_user, payload.name)
    return get_me(session, user)
