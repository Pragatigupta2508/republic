from typing import Optional

from fastapi import APIRouter, HTTPException

from app.database.connection import db
from app.schemas.squad import SquadCreate, SquadJoin
from app.services.squad_service import create_squad, enrich_squad, join_squad_by_code

router = APIRouter(prefix="/api/squads", tags=["Squads"])


@router.post("", status_code=201)
def api_create_squad(payload: SquadCreate):
    return create_squad(
        squad_name=payload.squad_name,
        user_id=payload.user_id,
        mission_title=payload.mission_title or "THE 120-MINUTE SQUAD CHALLENGE",
        target_minutes=payload.target_minutes or 120,
    )


@router.post("/join")
def api_join_squad(payload: SquadJoin):
    return join_squad_by_code(join_code=payload.join_code, user_id=payload.user_id)


@router.get("")
def list_squads(user_id: Optional[str] = None):
    docs = db.get_collection("squads").find({})
    return [enrich_squad(s, viewer_user_id=user_id) for s in docs]


@router.get("/{squad_id}")
def get_squad(squad_id: str, user_id: Optional[str] = None):
    squad = db.get_collection("squads").find_one({"squad_id": squad_id})
    if not squad:
        raise HTTPException(status_code=404, detail="Squad not found")
    return enrich_squad(squad, viewer_user_id=user_id)


@router.get("/{squad_id}/members")
def get_squad_members(squad_id: str, user_id: Optional[str] = None):
    squad = db.get_collection("squads").find_one({"squad_id": squad_id})
    if not squad:
        raise HTTPException(status_code=404, detail="Squad not found")
    enriched = enrich_squad(squad, viewer_user_id=user_id)
    return {"squad_id": squad_id, "squad_name": enriched["squad_name"], "members": enriched["members"]}
