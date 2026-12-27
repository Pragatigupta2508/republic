"""Workout persistence and completion workflow."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException
from pymongo import DESCENDING

from app.database.connection import db
from app.schemas.workout import WorkoutCompleteResponse, WorkoutPlan
from app.services.ai_engine import generate_personalized_workout
from app.services.progress_service import get_user_progress, unlock_achievement
from app.services.squad_service import contribute_to_mission


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def create_and_store_workout(
    user_id: str,
    available_time: Optional[int] = None,
    equipment: Optional[str] = None,
    energy_level: str = "normal",
    focus: Optional[str] = None,
    is_comeback: bool = False,
    days_missed: int = 0,
    feedback_note: Optional[str] = None,
) -> WorkoutPlan:
    user = db.get_collection("users").find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    recent = db.get_collection("workouts").find(
        {"user_id": user_id},
        sort=[("created_at", DESCENDING)],
        limit=5,
    )
    plan = await generate_personalized_workout(
        user=user,
        recent_workouts=recent,
        available_time=available_time,
        equipment=equipment,
        energy_level=energy_level,
        focus=focus,
        is_comeback=is_comeback,
        days_missed=days_missed,
        feedback_note=feedback_note,
    )
    db.get_collection("workouts").insert_one(plan.model_dump())
    return plan


def get_workout_by_id(workout_id: str) -> Dict[str, Any]:
    doc = db.get_collection("workouts").find_one({"workout_id": workout_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Workout not found")
    return doc


def list_user_workouts(user_id: str, limit: int = 15) -> List[Dict[str, Any]]:
    return db.get_collection("workouts").find(
        {"user_id": user_id},
        sort=[("created_at", DESCENDING)],
        limit=limit,
    )


def complete_workout(
    workout_id: str,
    actual_duration: Optional[int] = None,
    completed_exercise_ids: Optional[List[str]] = None,
    feedback: Optional[str] = "just_right",
    contribute_to_squad: bool = True,
) -> WorkoutCompleteResponse:
    workouts_col = db.get_collection("workouts")
    doc = workouts_col.find_one({"workout_id": workout_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Workout not found")

    user_id = doc["user_id"]
    completed_ids = set(completed_exercise_ids or [])
    exercises = doc.get("exercises", [])
    for ex in exercises:
        if not completed_ids or ex.get("exercise_id") in completed_ids:
            ex["completed"] = True

    duration = int(actual_duration or doc.get("duration") or 20)
    already_completed = bool(doc.get("completed"))
    now_iso = _utc_now_iso()

    # Check if user was in comeback mode before clearing simulated flag
    user = db.get_collection("users").find_one({"user_id": user_id}) or {}
    pre_progress = get_user_progress(user_id)
    was_comeback = bool(
        doc.get("is_comeback")
        or user.get("comeback_mode_simulated")
        or pre_progress.get("days_since_last_workout", 0) >= 3
    )

    xp_earned = 0
    new_achievements: List[Dict[str, Any]] = []
    mission_pct: Optional[float] = None
    mission_completed = False
    squad_minutes = 0

    if not already_completed:
        completed_count = sum(1 for ex in exercises if ex.get("completed"))
        xp_earned = 40 + (duration * 3) + (completed_count * 5)
        if was_comeback:
            xp_earned += 25

        workouts_col.update_one(
            {"workout_id": workout_id},
            {
                "$set": {
                    "exercises": exercises,
                    "completed": True,
                    "completed_at": now_iso,
                    "feedback": feedback,
                    "duration": duration,
                }
            },
        )

        # Record activity history
        db.get_collection("activity_history").insert_one(
            {
                "activity_id": f"act-{uuid.uuid4().hex[:10]}",
                "user_id": user_id,
                "workout_id": workout_id,
                "workout_title": doc.get("workout_title", "Workout"),
                "duration": duration,
                "xp_earned": xp_earned,
                "activity_date": now_iso,
            }
        )

        # Clear simulated comeback flag once they show up!
        if user.get("comeback_mode_simulated"):
            db.get_collection("users").update_one(
                {"user_id": user_id},
                {"$set": {"comeback_mode_simulated": False}},
            )

        # Contribute to squad mission automatically if user belongs to a squad
        squad_id = user.get("squad_id")
        if contribute_to_squad and squad_id:
            squad = db.get_collection("squads").find_one({"squad_id": squad_id})
            if squad and squad.get("mission_id"):
                updated_mission = contribute_to_mission(
                    mission_id=squad["mission_id"],
                    user_id=user_id,
                    minutes=duration,
                    note=f"finished {doc.get('workout_title', 'a workout')} (+{duration} min).",
                )
                squad_minutes = duration
                mission_pct = updated_mission.get("completion_pct")
                mission_completed = bool(updated_mission.get("is_completed"))
                new_achievements.extend(updated_mission.get("new_achievements", []))

        # Unlock milestones
        first_rep = unlock_achievement(user_id, "first_rep")
        if first_rep:
            new_achievements.append(first_rep)

        if was_comeback:
            cb = unlock_achievement(user_id, "three_day_comeback")
            if cb:
                new_achievements.append(cb)

        post_progress = get_user_progress(user_id)
        if post_progress["current_streak"] >= 5:
            cc = unlock_achievement(user_id, "consistency_champion")
            if cc:
                new_achievements.append(cc)
        if post_progress["weekly_workouts_completed"] >= 3:
            fw = unlock_achievement(user_id, "first_week_complete")
            if fw:
                new_achievements.append(fw)

    post_progress = get_user_progress(user_id)
    updated_doc = workouts_col.find_one({"workout_id": workout_id}) or doc

    celebration = (
        "Welcome back. Showing up after a pause takes real strength."
        if was_comeback
        else "You showed up today. That's a win."
    )

    return WorkoutCompleteResponse(
        workout=WorkoutPlan(**updated_doc),
        xp_earned=xp_earned,
        total_xp=post_progress["total_xp"],
        current_streak=post_progress["current_streak"],
        longest_streak=post_progress["longest_streak"],
        weekly_workouts_completed=post_progress["weekly_workouts_completed"],
        weekly_active_minutes=post_progress["weekly_active_minutes"],
        squad_contribution_minutes=squad_minutes,
        mission_progress_pct=mission_pct,
        mission_completed=mission_completed,
        new_achievements=new_achievements,
        celebration_message=celebration,
    )
