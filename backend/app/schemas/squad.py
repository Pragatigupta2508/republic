from typing import List, Optional
from pydantic import BaseModel, Field


class SquadCreate(BaseModel):
    squad_name: str = Field(..., min_length=2, max_length=50)
    user_id: str
    mission_title: Optional[str] = Field(default="THE 120-MINUTE SQUAD CHALLENGE", max_length=80)
    target_minutes: Optional[int] = Field(default=120, ge=30, le=600)


class SquadJoin(BaseModel):
    join_code: str = Field(..., min_length=4, max_length=12)
    user_id: str


class SquadMember(BaseModel):
    user_id: str
    name: str
    avatar_initials: str
    role: str = "Member"
    weekly_minutes: int = 0
    workouts_this_week: int = 0
    last_active: Optional[str] = None
    is_current_user: bool = False


class SquadActivityItem(BaseModel):
    activity_id: str
    user_name: str
    message: str
    minutes: int
    timestamp: str


class MissionCreate(BaseModel):
    squad_id: str
    mission_title: str = Field(..., min_length=3, max_length=80)
    target_minutes: int = Field(default=120, ge=30, le=1000)
    duration_days: int = Field(default=7, ge=3, le=30)


class MissionContribute(BaseModel):
    user_id: str
    minutes: int = Field(..., ge=1, le=180)
    note: Optional[str] = Field(default=None, max_length=140)
