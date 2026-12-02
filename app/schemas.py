from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    gamer_tag: str = Field(..., min_length=2, max_length=60)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    region: str = Field(default="India", max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class ScoreSubmitRequest(BaseModel):
    game_slug: str = Field(..., min_length=2, max_length=60)
    game_title: str = Field(..., min_length=2, max_length=100)
    score: int = Field(..., ge=0, le=10_000_000)
    outcome: str = Field(default="Completed", max_length=40)
    notes: Optional[str] = Field(default=None, max_length=300)


class StoreActionRequest(BaseModel):
    item_slug: str = Field(..., min_length=2, max_length=60)
    action: str = Field(..., pattern="^(buy|equip)$")
