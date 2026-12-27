from fastapi import APIRouter, HTTPException
from pymongo import DESCENDING

from app.database.connection import db
from app.schemas.ai import AIAdaptRequest, AIComebackRequest, AIWorkoutRequest, ComebackRecommendation
from app.schemas.workout import WorkoutPlan
from app.services.ai_engine import get_ai_status
from app.services.progress_service import get_user_progress
from app.services.workout_service import create_and_store_workout

router = APIRouter(prefix="/api/ai", tags=["AI Personalization"])


@router.get("/status")
def ai_status():
    return get_ai_status()


@router.get("/recommendations")
def get_recommendations(user_id: str):
    user = db.get_collection("users").find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    recent = db.get_collection("workouts").find(
        {"user_id": user_id},
        sort=[("created_at", DESCENDING)],
        limit=5,
    )
    progress = get_user_progress(user_id)
    return {
        "ai_engine": get_ai_status(),
        "user_id": user_id,
        "comeback_recommended": progress["comeback_needed"],
        "days_since_last_workout": progress["days_since_last_workout"],
        "recommendations": recent,
    }


@router.post("/generate-workout", response_model=WorkoutPlan, status_code=201)
async def ai_generate_workout(payload: AIWorkoutRequest):
    return await create_and_store_workout(
        user_id=payload.user_id,
        available_time=payload.available_time,
        equipment=payload.equipment,
        energy_level=payload.energy_level or "normal",
        focus=payload.focus,
        feedback_note=payload.feedback_note,
    )


@router.post("/adapt-workout", response_model=WorkoutPlan, status_code=201)
async def ai_adapt_workout(payload: AIAdaptRequest):
    user = db.get_collection("users").find_one({"user_id": payload.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    note = payload.reason or "Adapted based on your current time and energy."
    return await create_and_store_workout(
        user_id=payload.user_id,
        available_time=payload.new_duration or user.get("available_time", 20),
        equipment=payload.new_equipment or user.get("equipment", "none"),
        energy_level=payload.energy_level or "normal",
        feedback_note=note,
    )


@router.post("/comeback-recommendation", response_model=ComebackRecommendation)
async def ai_comeback_recommendation(payload: AIComebackRequest):
    user = db.get_collection("users").find_one({"user_id": payload.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    progress = get_user_progress(payload.user_id)
    days_missed = (
        payload.days_missed
        if payload.days_missed is not None
        else max(progress["days_since_last_workout"], 3 if user.get("comeback_mode_simulated") else 0)
    )
    planned_per_week = max(2, len(user.get("preferred_days", ["Mon", "Wed", "Fri"])))
    missed_sessions = max(1, round((days_missed / 7) * planned_per_week)) if days_missed >= 2 else 0
    comeback_needed = days_missed >= 3 or bool(user.get("comeback_mode_simulated"))

    restart_duration = 10 if days_missed >= 6 else 12 if days_missed >= 4 else 15
    suggested_plan = await create_and_store_workout(
        user_id=payload.user_id,
        available_time=restart_duration,
        equipment=user.get("equipment", "none"),
        energy_level="low",
        is_comeback=True,
        days_missed=max(days_missed, 3),
        feedback_note="Gentle comeback workout with extra rest and zero pressure.",
    )

    preferred = user.get("preferred_days", ["Mon", "Wed", "Fri"])
    schedule_msg = (
        f"Instead of trying to 'make up' missed sessions, we shifted your target to 2 calm "
        f"10–15 min sessions over the next 4 days, then easing back into {', '.join(preferred[:3])}."
    )

    return ComebackRecommendation(
        is_comeback_needed=comeback_needed,
        days_since_last_workout=days_missed,
        missed_planned_sessions=missed_sessions,
        headline="Hey, it's okay. Progress isn't a straight line.",
        message=(
            f"You haven't logged a session in {days_missed} days — and your progress is completely safe. "
            "No streaks erased to punish you, no catching up required. Just one gentle restart moves you forward."
        ),
        encouragement_points=[
            "Your total XP, completed workouts, and achievements remain intact.",
            f"We trimmed today's plan to {restart_duration} minutes so starting feels effortless.",
            "Showing up once this week unlocks extra comeback momentum with your squad.",
        ],
        suggested_schedule_adjustment=schedule_msg,
        restart_workout_duration=restart_duration,
        generated_by=suggested_plan.generated_by,
        generation_source=suggested_plan.generation_source,
        suggested_workout=suggested_plan.model_dump(),
    )
