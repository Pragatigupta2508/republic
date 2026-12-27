from fastapi import APIRouter, HTTPException

from app.database.connection import db
from app.schemas.squad import MissionContribute, MissionCreate
from app.services.squad_service import contribute_to_mission, create_mission, enrich_mission

router = APIRouter(prefix="/api/missions", tags=["Squad Missions"])


@router.post("", status_code=201)
def api_create_mission(payload: MissionCreate):
    return create_mission(
        squad_id=payload.squad_id,
        mission_title=payload.mission_title,
        target_minutes=payload.target_minutes,
        duration_days=payload.duration_days,
    )


@router.get("/{mission_id}")
def get_mission(mission_id: str):
    mission = db.get_collection("missions").find_one({"mission_id": mission_id})
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    squad = db.get_collection("squads").find_one({"squad_id": mission["squad_id"]})
    return enrich_mission(mission, squad)


@router.post("/{mission_id}/contribute")
def api_contribute(mission_id: str, payload: MissionContribute):
    return contribute_to_mission(
        mission_id=mission_id,
        user_id=payload.user_id,
        minutes=payload.minutes,
        note=payload.note,
    )
