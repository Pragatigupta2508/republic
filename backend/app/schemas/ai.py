from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class AIWorkoutRequest(BaseModel):
    user_id: str
    available_time: Optional[int] = Field(default=None, ge=5, le=90)
    equipment: Optional[Literal["none", "dumbbells", "full_gym"]] = None
    focus: Optional[str] = None
    energy_level: Optional[Literal["low", "normal", "high"]] = "normal"
    feedback_note: Optional[str] = Field(default=None, max_length=240)


class AIAdaptRequest(BaseModel):
    user_id: str
    workout_id: Optional[str] = None
    new_duration: Optional[int] = Field(default=None, ge=10, le=60)
    new_equipment: Optional[Literal["none", "dumbbells", "full_gym"]] = None
    energy_level: Optional[Literal["low", "normal", "high"]] = "normal"
    reason: Optional[str] = Field(default=None, max_length=200)


class AIComebackRequest(BaseModel):
    user_id: str
    days_missed: Optional[int] = Field(default=None, ge=0, le=60)


class StructuredAIWorkoutDraft(BaseModel):
    """Schema used to strictly validate raw LLM JSON outputs before saving."""
    workout_title: str = Field(..., min_length=3, max_length=80)
    subtitle: str = Field(default="Tailored to your energy and schedule.", max_length=140)
    difficulty: Literal["Gentle", "Beginner", "Moderate", "Challenging"] = "Beginner"
    ai_note: str = Field(..., min_length=5, max_length=280)
    exercises: List[dict] = Field(..., min_length=3, max_length=8)


class ComebackRecommendation(BaseModel):
    is_comeback_needed: bool
    days_since_last_workout: int
    missed_planned_sessions: int
    headline: str
    message: str
    encouragement_points: List[str]
    suggested_schedule_adjustment: str
    restart_workout_duration: int
    generated_by: str
    generation_source: Literal["llm_gemini", "llm_openai", "deterministic_fallback"]
    suggested_workout: dict
