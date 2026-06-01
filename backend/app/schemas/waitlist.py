from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class WaitlistCreate(BaseModel):
    email: EmailStr
    source: str = Field(default="landing", max_length=80)


class WaitlistRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    source: str
    created_at: datetime
