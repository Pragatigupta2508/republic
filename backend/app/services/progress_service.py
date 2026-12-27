"""Progress tracking, streak calculation, weekly analytics, and achievements."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Tuple

from pymongo import DESCENDING

from app.database.connection import db
from app.models.constants import ACHIEVEMENT_CATALOG, ACHIEVEMENT_MAP


def _parse_date(iso_str: str) -> datetime:
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        return datetime.now(timezone.utc)


def calculate_streaks(activities: List[Dict[str, Any]]) -> Tuple[int, int, int]:
    """Returns (current_streak, longest_streak, days_since_last_workout)."""
    if not activities:
        return 0, 0, 7

    unique_days = sorted({_parse_date(a["activity_date"]).date() for a in activities})
    today = datetime.now(timezone.utc).date()
    days_since_last = max(0, (today - unique_days[-1]).days)

    # Longest streak
    longest = 1
    run = 1
    for i in range(1, len(unique_days)):
        if (unique_days[i] - unique_days[i - 1]).days == 1:
            run += 1
            longest = max(longest, run)
        else:
            run = 1

    # Current streak: forgiving grace window of 1 rest day
    current = 0
    if days_since_last <= 1:
        current = 1
        for i in range(len(unique_days) - 2, -1, -1):
            if (unique_days[i + 1] - unique_days[i]).days == 1:
                current += 1
            else:
                break
    return current, longest, days_since_last


def unlock_achievement(user_id: str, achievement_type: str) -> Dict[str, Any] | None:
    meta = ACHIEVEMENT_MAP.get(achievement_type)
    if not meta:
        return None
    col = db.get_collection("achievements")
    existing = col.find_one({"user_id": user_id, "achievement_type": achievement_type})
    if existing:
        return None
    doc = {
        "achievement_id": f"ach-{uuid.uuid4().hex[:10]}",
        "user_id": user_id,
        "achievement_type": achievement_type,
        "unlocked_at": datetime.now(timezone.utc).isoformat(),
    }
    col.insert_one(doc)
    return {**meta, "unlocked": True, "unlocked_at": doc["unlocked_at"]}


def get_user_achievements(user_id: str) -> List[Dict[str, Any]]:
    unlocked_docs = db.get_collection("achievements").find({"user_id": user_id})
    unlocked_map = {d["achievement_type"]: d["unlocked_at"] for d in unlocked_docs}
    result: List[Dict[str, Any]] = []
    for meta in ACHIEVEMENT_CATALOG:
        at = meta["achievement_type"]
        result.append(
            {
                **meta,
                "unlocked": at in unlocked_map,
                "unlocked_at": unlocked_map.get(at),
            }
        )
    return result


def get_user_progress(user_id: str) -> Dict[str, Any]:
    activities = db.get_collection("activity_history").find(
        {"user_id": user_id},
        sort=[("activity_date", DESCENDING)],
    )
    user = db.get_collection("users").find_one({"user_id": user_id}) or {}
    preferred_days = user.get("preferred_days", ["Mon", "Wed", "Fri", "Sat"])
    weekly_goal_sessions = max(3, min(6, len(preferred_days)))

    current_streak, longest_streak, days_since_last = calculate_streaks(activities)
    # Respect demo comeback simulation flag without deleting user's real history
    if user.get("comeback_mode_simulated"):
        days_since_last = max(days_since_last, 4)

    today = datetime.now(timezone.utc).date()
    week_start = today - timedelta(days=6)

    weekly_minutes_by_day: Dict[str, int] = {}
    weekly_chart: List[Dict[str, Any]] = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        key = d.isoformat()
        weekly_minutes_by_day[key] = 0
        weekly_chart.append(
            {
                "date": key,
                "day": d.strftime("%a"),
                "minutes": 0,
                "workouts": 0,
            }
        )
    chart_lookup = {row["date"]: row for row in weekly_chart}

    total_minutes = 0
    total_xp = 0
    weekly_workouts = 0
    weekly_minutes = 0

    for act in activities:
        mins = int(act.get("duration", 0))
        xp = int(act.get("xp_earned", 0))
        total_minutes += mins
        total_xp += xp
        dt_date = _parse_date(act["activity_date"]).date()
        if dt_date >= week_start:
            weekly_workouts += 1
            weekly_minutes += mins
            k = dt_date.isoformat()
            if k in chart_lookup:
                chart_lookup[k]["minutes"] += mins
                chart_lookup[k]["workouts"] += 1

    # Add achievement bonus XP
    achievements = get_user_achievements(user_id)
    for ach in achievements:
        if ach["unlocked"]:
            total_xp += int(ach.get("xp_bonus", 0))

    # Count completed workouts
    completed_workouts = db.get_collection("workouts").find(
        {"user_id": user_id, "completed": True},
        sort=[("completed_at", DESCENDING)],
        limit=20,
    )

    level = 1 + (total_xp // 250)
    level_xp_floor = (level - 1) * 250
    xp_to_next_level = 250 - (total_xp - level_xp_floor)

    return {
        "user_id": user_id,
        "total_workouts": len(activities),
        "total_active_minutes": total_minutes,
        "total_xp": total_xp,
        "level": level,
        "level_progress_pct": round(((total_xp - level_xp_floor) / 250) * 100, 1),
        "xp_to_next_level": xp_to_next_level,
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "days_since_last_workout": days_since_last,
        "comeback_needed": days_since_last >= 3,
        "weekly_workouts_completed": weekly_workouts,
        "weekly_goal_sessions": weekly_goal_sessions,
        "weekly_active_minutes": weekly_minutes,
        "weekly_completion_pct": min(100, round((weekly_workouts / max(1, weekly_goal_sessions)) * 100)),
        "weekly_chart": weekly_chart,
        "recent_history": [
            {
                "workout_id": w["workout_id"],
                "workout_title": w["workout_title"],
                "duration": w["duration"],
                "difficulty": w.get("difficulty", "Beginner"),
                "completed_at": w.get("completed_at") or w.get("created_at"),
                "generated_by": w.get("generated_by", ""),
                "is_comeback": w.get("is_comeback", False),
            }
            for w in completed_workouts[:10]
        ],
        "achievements_unlocked": sum(1 for a in achievements if a["unlocked"]),
        "achievements_total": len(achievements),
    }
