from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class WarmupCooldownStep(BaseModel):
    name: str
    duration: str
    tip: str


class ExerciseItem(BaseModel):
    exercise_id: str
    name: str
    sets: int = Field(ge=1, le=6)
    reps: str
    rest_seconds: int = Field(ge=10, le=180)
    muscle_group: str = "Full Body"
    explanation: str
    completed: bool = False


class WorkoutPlan(BaseModel):
    workout_id: str
    user_id: str
    workout_title: str
    subtitle: str = ""
    duration: int = Field(ge=5, le=90)
    difficulty: Literal["Gentle", "Beginner", "Moderate", "Challenging"] = "Beginner"
    equipment: str = "none"
    warmup: List[WarmupCooldownStep] = Field(default_factory=list)
    exercises: List[ExerciseItem]
    cooldown: List[WarmupCooldownStep] = Field(default_factory=list)
    ai_note: str = ""
    safety_reminder: str = ""
    generated_by: str = "deterministic_fallback"
    generation_source: Literal["llm_gemini", "llm_openai", "deterministic_fallback"] = "deterministic_fallback"
    is_comeback: bool = False
    completed: bool = False
    completed_at: Optional[str] = None
    feedback: Optional[str] = None
    created_at: str


class WorkoutGenerateRequest(BaseModel):
    user_id: str
    available_time: Optional[int] = Field(default=None, ge=5, le=90)
    equipment: Optional[Literal["none", "dumbbells", "full_gym"]] = None
    focus: Optional[str] = None
    energy_level: Optional[Literal["low", "normal", "high"]] = "normal"


class WorkoutCompleteRequest(BaseModel):
    actual_duration: Optional[int] = Field(default=None, ge=1, le=180)
    completed_exercise_ids: List[str] = Field(default_factory=list)
    feedback: Optional[Literal["too_easy", "just_right", "challenging"]] = "just_right"
    contribute_to_squad: bool = True


class WorkoutCompleteResponse(BaseModel):
    workout: WorkoutPlan
    xp_earned: int
    total_xp: int
    current_streak: int
    longest_streak: int
    weekly_workouts_completed: int
    weekly_active_minutes: int
    squad_contribution_minutes: int
    mission_progress_pct: Optional[float] = None
    mission_completed: bool = False
    new_achievements: List[dict] = Field(default_factory=list)
    celebration_message: str
