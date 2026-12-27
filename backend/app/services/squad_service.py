"""Squads, join codes, collaborative missions, and collective contribution tracking."""

from __future__ import annotations

import random
import string
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException

from app.database.connection import db
from app.services.progress_service import unlock_achievement


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _initials(name: str) -> str:
    parts = [p for p in name.strip().split() if p]
    if not parts:
        return "RP"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def _generate_join_code() -> str:
    col = db.get_collection("squads")
    for _ in range(15):
        code = "REP" + "".join(random.choices(string.digits, k=3))
        if not col.find_one({"join_code": code}):
            return code
    return "REP" + uuid.uuid4().hex[:3].upper()


def _days_remaining(end_date_iso: str) -> int:
    try:
        end_dt = datetime.fromisoformat(end_date_iso.replace("Z", "+00:00"))
        if end_dt.tzinfo is None:
            end_dt = end_dt.replace(tzinfo=timezone.utc)
        delta = (end_dt.date() - _utc_now().date()).days
        return max(0, delta)
    except Exception:
        return 3


def enrich_mission(mission: Dict[str, Any], squad: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    target = max(1, int(mission.get("target_minutes", 120)))
    completed = int(mission.get("completed_minutes", 0))
    pct = min(100.0, round((completed / target) * 100, 1))
    remaining = max(0, target - completed)
    member_contributions = mission.get("member_contributions", [])
    return {
        **mission,
        "completion_pct": pct,
        "remaining_minutes": remaining,
        "days_remaining": _days_remaining(mission.get("end_date", "")),
        "member_contributions": sorted(
            member_contributions,
            key=lambda x: x.get("minutes", 0),
            reverse=True,
        ),
        "squad_name": squad.get("squad_name") if squad else mission.get("squad_name", "Squad"),
        "is_completed": completed >= target or mission.get("status") == "completed",
    }


def enrich_squad(squad: Dict[str, Any], viewer_user_id: Optional[str] = None) -> Dict[str, Any]:
    mission_col = db.get_collection("missions")
    mission = mission_col.find_one({"mission_id": squad.get("mission_id")}) if squad.get("mission_id") else None
    enriched_mission = enrich_mission(mission, squad) if mission else None

    members = []
    for m in squad.get("members", []):
        members.append(
            {
                **m,
                "avatar_initials": m.get("avatar_initials") or _initials(m.get("name", "U")),
                "is_current_user": bool(viewer_user_id and m.get("user_id") == viewer_user_id),
            }
        )
    members.sort(key=lambda x: x.get("weekly_minutes", 0), reverse=True)

    total_weekly_minutes = sum(int(m.get("weekly_minutes", 0)) for m in members)
    return {
        "squad_id": squad["squad_id"],
        "squad_name": squad["squad_name"],
        "join_code": squad["join_code"],
        "members": members,
        "member_count": len(members),
        "total_weekly_minutes": total_weekly_minutes,
        "activity_feed": list(reversed(squad.get("activity_feed", [])))[:10],
        "mission_id": squad.get("mission_id"),
        "mission": enriched_mission,
        "created_at": squad["created_at"],
    }


def create_squad(
    squad_name: str,
    user_id: str,
    mission_title: str = "THE 120-MINUTE SQUAD CHALLENGE",
    target_minutes: int = 120,
) -> Dict[str, Any]:
    user = db.get_collection("users").find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    now = _utc_now()
    squad_id = f"squad-{uuid.uuid4().hex[:8]}"
    mission_id = f"mission-{uuid.uuid4().hex[:8]}"
    join_code = _generate_join_code()

    member = {
        "user_id": user["user_id"],
        "name": user["name"],
        "avatar_initials": _initials(user["name"]),
        "role": "Founder",
        "weekly_minutes": 0,
        "workouts_this_week": 0,
        "last_active": "Just joined",
    }
    mission_doc = {
        "mission_id": mission_id,
        "squad_id": squad_id,
        "mission_title": mission_title,
        "target_minutes": target_minutes,
        "completed_minutes": 0,
        "member_contributions": [
            {
                "user_id": user["user_id"],
                "name": user["name"],
                "avatar_initials": _initials(user["name"]),
                "minutes": 0,
                "sessions": 0,
            }
        ],
        "start_date": now.isoformat(),
        "end_date": (now + timedelta(days=7)).isoformat(),
        "status": "active",
    }
    squad_doc = {
        "squad_id": squad_id,
        "squad_name": squad_name.strip(),
        "join_code": join_code,
        "members": [member],
        "mission_id": mission_id,
        "activity_feed": [
            {
                "activity_id": f"sa-{uuid.uuid4().hex[:8]}",
                "user_name": user["name"],
                "message": f"created {squad_name.strip()} and launched the weekly mission.",
                "minutes": 0,
                "timestamp": now.isoformat(),
            }
        ],
        "created_at": now.isoformat(),
    }

    db.get_collection("missions").insert_one(mission_doc)
    db.get_collection("squads").insert_one(squad_doc)
    db.get_collection("users").update_one({"user_id": user_id}, {"$set": {"squad_id": squad_id}})
    return enrich_squad(squad_doc, viewer_user_id=user_id)


def join_squad_by_code(join_code: str, user_id: str) -> Dict[str, Any]:
    code = join_code.strip().upper()
    user = db.get_collection("users").find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    squad_col = db.get_collection("squads")
    squad = squad_col.find_one({"join_code": code})
    if not squad:
        raise HTTPException(status_code=404, detail=f"No squad found with join code '{code}'. Try REP120.")

    members = squad.get("members", [])
    if not any(m.get("user_id") == user_id for m in members):
        members.append(
            {
                "user_id": user["user_id"],
                "name": user["name"],
                "avatar_initials": _initials(user["name"]),
                "role": "Member",
                "weekly_minutes": 0,
                "workouts_this_week": 0,
                "last_active": "Just joined",
            }
        )
        feed = squad.get("activity_feed", [])
        feed.append(
            {
                "activity_id": f"sa-{uuid.uuid4().hex[:8]}",
                "user_name": user["name"],
                "message": "joined the squad. Let's move together!",
                "minutes": 0,
                "timestamp": _utc_now().isoformat(),
            }
        )
        squad_col.update_one(
            {"squad_id": squad["squad_id"]},
            {"$set": {"members": members, "activity_feed": feed}},
        )
        if squad.get("mission_id"):
            mission_col = db.get_collection("missions")
            mission = mission_col.find_one({"mission_id": squad["mission_id"]})
            if mission:
                contribs = mission.get("member_contributions", [])
                if not any(c.get("user_id") == user_id for c in contribs):
                    contribs.append(
                        {
                            "user_id": user["user_id"],
                            "name": user["name"],
                            "avatar_initials": _initials(user["name"]),
                            "minutes": 0,
                            "sessions": 0,
                        }
                    )
                    mission_col.update_one(
                        {"mission_id": mission["mission_id"]},
                        {"$set": {"member_contributions": contribs}},
                    )
        squad = squad_col.find_one({"squad_id": squad["squad_id"]}) or squad

    db.get_collection("users").update_one(
        {"user_id": user_id},
        {"$set": {"squad_id": squad["squad_id"]}},
    )
    return enrich_squad(squad, viewer_user_id=user_id)


def create_mission(
    squad_id: str,
    mission_title: str,
    target_minutes: int = 120,
    duration_days: int = 7,
) -> Dict[str, Any]:
    squad = db.get_collection("squads").find_one({"squad_id": squad_id})
    if not squad:
        raise HTTPException(status_code=404, detail="Squad not found")
    now = _utc_now()
    mission_id = f"mission-{uuid.uuid4().hex[:8]}"
    contribs = [
        {
            "user_id": m["user_id"],
            "name": m["name"],
            "avatar_initials": m.get("avatar_initials") or _initials(m["name"]),
            "minutes": 0,
            "sessions": 0,
        }
        for m in squad.get("members", [])
    ]
    mission_doc = {
        "mission_id": mission_id,
        "squad_id": squad_id,
        "mission_title": mission_title.strip(),
        "target_minutes": target_minutes,
        "completed_minutes": 0,
        "member_contributions": contribs,
        "start_date": now.isoformat(),
        "end_date": (now + timedelta(days=duration_days)).isoformat(),
        "status": "active",
    }
    db.get_collection("missions").insert_one(mission_doc)
    db.get_collection("squads").update_one(
        {"squad_id": squad_id},
        {"$set": {"mission_id": mission_id}},
    )
    return enrich_mission(mission_doc, squad)


def contribute_to_mission(
    mission_id: str,
    user_id: str,
    minutes: int,
    note: Optional[str] = None,
) -> Dict[str, Any]:
    mission_col = db.get_collection("missions")
    mission = mission_col.find_one({"mission_id": mission_id})
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")

    user = db.get_collection("users").find_one({"user_id": user_id})
    user_name = user["name"] if user else "Teammate"
    squad_col = db.get_collection("squads")
    squad = squad_col.find_one({"squad_id": mission["squad_id"]})

    contribs = mission.get("member_contributions", [])
    found = False
    for c in contribs:
        if c.get("user_id") == user_id:
            c["minutes"] = int(c.get("minutes", 0)) + minutes
            c["sessions"] = int(c.get("sessions", 0)) + 1
            found = True
            break
    if not found:
        contribs.append(
            {
                "user_id": user_id,
                "name": user_name,
                "avatar_initials": _initials(user_name),
                "minutes": minutes,
                "sessions": 1,
            }
        )

    new_completed = int(mission.get("completed_minutes", 0)) + minutes
    new_status = "completed" if new_completed >= int(mission.get("target_minutes", 120)) else "active"
    mission_col.update_one(
        {"mission_id": mission_id},
        {
            "$set": {
                "completed_minutes": new_completed,
                "member_contributions": contribs,
                "status": new_status,
            }
        },
    )

    if squad:
        members = squad.get("members", [])
        for m in members:
            if m.get("user_id") == user_id:
                m["weekly_minutes"] = int(m.get("weekly_minutes", 0)) + minutes
                m["workouts_this_week"] = int(m.get("workouts_this_week", 0)) + 1
                m["last_active"] = "Just now"
                break
        feed = squad.get("activity_feed", [])
        msg = note or f"logged +{minutes} active minutes toward the squad mission."
        feed.append(
            {
                "activity_id": f"sa-{uuid.uuid4().hex[:8]}",
                "user_name": user_name,
                "message": msg,
                "minutes": minutes,
                "timestamp": _utc_now().isoformat(),
            }
        )
        squad_col.update_one(
            {"squad_id": squad["squad_id"]},
            {"$set": {"members": members, "activity_feed": feed}},
        )

    # Unlock squad badges
    newly_unlocked = []
    badge = unlock_achievement(user_id, "squad_player")
    if badge:
        newly_unlocked.append(badge)
    if new_status == "completed":
        finisher = unlock_achievement(user_id, "mission_finisher")
        if finisher:
            newly_unlocked.append(finisher)

    updated = mission_col.find_one({"mission_id": mission_id}) or mission
    enriched = enrich_mission(updated, squad)
    enriched["new_achievements"] = newly_unlocked
    return enriched
