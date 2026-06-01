from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlmodel import Session

from app.core.dependencies import get_user_by_email
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserPublic


class AuthService:
    @staticmethod
    def register(session: Session, payload: RegisterRequest) -> TokenResponse:
        existing = get_user_by_email(session, payload.email)
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

        user = User(
            name=payload.name.strip(),
            email=payload.email.lower(),
            hashed_password=hash_password(payload.password),
            role=UserRole.USER,
        )
        session.add(user)
        session.commit()
        session.refresh(user)
        return AuthService._token_response(user)

    @staticmethod
    def login(session: Session, payload: LoginRequest) -> TokenResponse:
        user = get_user_by_email(session, payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
        return AuthService._token_response(user)

    @staticmethod
    def update_name(session: Session, user: User, name: str) -> User:
        user.name = name.strip()
        user.updated_at = datetime.now(UTC)
        session.add(user)
        session.commit()
        session.refresh(user)
        return user

    @staticmethod
    def _token_response(user: User) -> TokenResponse:
        token = create_access_token(subject=str(user.id), role=user.role.value)
        return TokenResponse(access_token=token, user=UserPublic.model_validate(user))
