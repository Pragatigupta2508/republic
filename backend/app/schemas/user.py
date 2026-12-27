from typing import List, Literal, Optional
from pydantic import BaseModel, Field

FitnessLevel = Literal["beginner", "intermediate"]
GoalType = Literal["general_fitness", "strength", "flexibility", "weight_management"]
EquipmentType = Literal["none", "dumbbells", "full_gym"]
ActivityLevel = Literal["sedentary", "lightly_active", "moderately_active"]


class UserCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)
    age: int = Field(..., ge=13, le=90)
    fitness_level: FitnessLevel = "beginner"
    goals: List[GoalType] = Field(default_factory=lambda: ["general_fitness"])
    available_time: int = Field(default=20, ge=5, le=90)
    equipment: EquipmentType = "none"
    preferred_days: List[str] = Field(default_factory=lambda: ["Mon", "Wed", "Fri", "Sat"])
    activity_level: ActivityLevel = "lightly_active"
    is_demo: bool = False


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=60)
    age: Optional[int] = Field(default=None, ge=13, le=90)
    fitness_level: Optional[FitnessLevel] = None
    goals: Optional[List[GoalType]] = None
    available_time: Optional[int] = Field(default=None, ge=5, le=90)
    equipment: Optional[EquipmentType] = None
    preferred_days: Optional[List[str]] = None
    activity_level: Optional[ActivityLevel] = None
    squad_id: Optional[str] = None
    comeback_mode_simulated: Optional[bool] = None


class UserResponse(BaseModel):
    user_id: str
    name: str
    age: int
    fitness_level: str
    goals: List[str]
    available_time: int
    equipment: str
    preferred_days: List[str]
    activity_level: str = "lightly_active"
    squad_id: Optional[str] = None
    is_demo: bool = False
    comeback_mode_simulated: bool = False
    created_at: str
