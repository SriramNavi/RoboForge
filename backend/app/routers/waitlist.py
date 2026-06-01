from fastapi import APIRouter, status
from sqlmodel import select

from app.core.dependencies import SessionDep
from app.models.waitlist import WaitlistSignup
from app.schemas.waitlist import WaitlistCreate, WaitlistRead

router = APIRouter(prefix="/waitlist", tags=["waitlist"])


@router.post("", response_model=WaitlistRead, status_code=status.HTTP_201_CREATED)
def join_waitlist(payload: WaitlistCreate, session: SessionDep) -> WaitlistSignup:
    email = payload.email.lower()
    existing = session.exec(select(WaitlistSignup).where(WaitlistSignup.email == email)).first()
    if existing:
        return existing

    signup = WaitlistSignup(email=email, source=payload.source)
    session.add(signup)
    session.commit()
    session.refresh(signup)
    return signup
