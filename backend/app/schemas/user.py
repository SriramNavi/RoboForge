from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import UserRole


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: UserRole
    created_at: datetime


class UserUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=120)


class UserWithStats(UserPublic):
    purchases_count: int = 0
    completed_lessons: int = 0
