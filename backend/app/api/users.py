import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.database.connection import db
from app.models.constants import DEMO_SQUAD_ID
from app.schemas.user import UserCreate, UserResponse, UserUpdate

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.post("", response_model=UserResponse, status_code=201)
def create_user(payload: UserCreate):
    user_id = f"usr-{uuid.uuid4().hex[:10]}"
    doc = {
        "user_id": user_id,
        "name": payload.name.strip(),
        "age": payload.age,
        "fitness_level": payload.fitness_level,
        "goals": payload.goals or ["general_fitness"],
        "available_time": payload.available_time,
        "equipment": payload.equipment,
        "preferred_days": payload.preferred_days,
        "activity_level": payload.activity_level,
        "squad_id": DEMO_SQUAD_ID if payload.is_demo else None,
        "is_demo": payload.is_demo,
        "comeback_mode_simulated": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    db.get_collection("users").insert_one(doc)
    return doc


@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: str):
    doc = db.get_collection("users").find_one({"user_id": user_id})
    if not doc:
        raise HTTPException(status_code=404, detail="User not found")
    return doc


@router.put("/{user_id}", response_model=UserResponse)
def update_user(user_id: str, payload: UserUpdate):
    col = db.get_collection("users")
    existing = col.find_one({"user_id": user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if updates:
        col.update_one({"user_id": user_id}, {"$set": updates})
    updated = col.find_one({"user_id": user_id})
    return updated
