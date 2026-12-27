from typing import List

from fastapi import APIRouter

from app.schemas.workout import (
    WorkoutCompleteRequest,
    WorkoutCompleteResponse,
    WorkoutGenerateRequest,
    WorkoutPlan,
)
from app.services.workout_service import (
    complete_workout,
    create_and_store_workout,
    get_workout_by_id,
    list_user_workouts,
)

router = APIRouter(prefix="/api/workouts", tags=["Workouts"])


@router.post("/generate", response_model=WorkoutPlan, status_code=201)
async def generate_workout(payload: WorkoutGenerateRequest):
    return await create_and_store_workout(
        user_id=payload.user_id,
        available_time=payload.available_time,
        equipment=payload.equipment,
        focus=payload.focus,
        energy_level=payload.energy_level or "normal",
    )


@router.get("/user/{user_id}", response_model=List[WorkoutPlan])
def get_user_workouts(user_id: str, limit: int = 15):
    return list_user_workouts(user_id, limit=min(50, max(1, limit)))


@router.get("/{workout_id}", response_model=WorkoutPlan)
def get_workout(workout_id: str):
    return get_workout_by_id(workout_id)


@router.post("/{workout_id}/complete", response_model=WorkoutCompleteResponse)
def finish_workout(workout_id: str, payload: WorkoutCompleteRequest):
    return complete_workout(
        workout_id=workout_id,
        actual_duration=payload.actual_duration,
        completed_exercise_ids=payload.completed_exercise_ids,
        feedback=payload.feedback,
        contribute_to_squad=payload.contribute_to_squad,
    )
