from fastapi import APIRouter, HTTPException

from app.database.connection import db
from app.services.progress_service import get_user_achievements, get_user_progress

router = APIRouter(prefix="/api", tags=["Progress & Achievements"])


@router.get("/progress/{user_id}")
def get_progress(user_id: str):
    user = db.get_collection("users").find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return get_user_progress(user_id)


@router.get("/achievements/{user_id}")
def get_achievements(user_id: str):
    user = db.get_collection("users").find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "user_id": user_id,
        "achievements": get_user_achievements(user_id),
    }
