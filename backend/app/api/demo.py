from fastapi import APIRouter
from pydantic import BaseModel

from app.database.connection import db
from app.models.constants import DEMO_SQUAD_ID, DEMO_USER_ID
from app.services.progress_service import get_user_progress
from app.services.seed_service import seed_demo_data
from app.services.squad_service import enrich_squad

router = APIRouter(prefix="/api/demo", tags=["Demo Experience"])


class ComebackToggle(BaseModel):
    enabled: bool = True


@router.get("/bootstrap")
def demo_bootstrap():
    seed_demo_data(force_reset=False)
    user = db.get_collection("users").find_one({"user_id": DEMO_USER_ID})
    squad = db.get_collection("squads").find_one({"squad_id": user.get("squad_id") or DEMO_SQUAD_ID}) if user else None
    progress = get_user_progress(DEMO_USER_ID) if user else None
    return {
        "user": user,
        "squad": enrich_squad(squad, viewer_user_id=DEMO_USER_ID) if squad else None,
        "progress": progress,
    }


@router.post("/reset")
def demo_reset():
    seed_demo_data(force_reset=True)
    user = db.get_collection("users").find_one({"user_id": DEMO_USER_ID})
    squad = db.get_collection("squads").find_one({"squad_id": DEMO_SQUAD_ID})
    return {
        "message": "Demo data reset successfully.",
        "user": user,
        "squad": enrich_squad(squad, viewer_user_id=DEMO_USER_ID) if squad else None,
        "progress": get_user_progress(DEMO_USER_ID),
    }


@router.post("/simulate-comeback/{user_id}")
def simulate_comeback(user_id: str, payload: ComebackToggle):
    db.get_collection("users").update_one(
        {"user_id": user_id},
        {"$set": {"comeback_mode_simulated": payload.enabled}},
    )
    return {
        "user_id": user_id,
        "comeback_mode_simulated": payload.enabled,
        "progress": get_user_progress(user_id),
    }
