"""Seeds rich, realistic demo data so reviewers can explore REPUBLIC immediately."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict

from app.database.connection import db
from app.models.constants import (
    COOLDOWN_TEMPLATES,
    DEMO_JOIN_CODE,
    DEMO_MISSION_ID,
    DEMO_SQUAD_ID,
    DEMO_USER_ID,
    SAFETY_REMINDER,
    WARMUP_TEMPLATES,
)


def _iso_days_ago(days: int, hour: int = 8) -> str:
    dt = datetime.now(timezone.utc) - timedelta(days=days)
    dt = dt.replace(hour=hour, minute=15, second=0, microsecond=0)
    return dt.isoformat()


def seed_demo_data(force_reset: bool = False) -> Dict[str, Any]:
    users_col = db.get_collection("users")
    workouts_col = db.get_collection("workouts")
    squads_col = db.get_collection("squads")
    missions_col = db.get_collection("missions")
    activity_col = db.get_collection("activity_history")
    ach_col = db.get_collection("achievements")

    if not force_reset and users_col.find_one({"user_id": DEMO_USER_ID}):
        return {"seeded": False, "demo_user_id": DEMO_USER_ID, "demo_squad_id": DEMO_SQUAD_ID}

    if force_reset:
        users_col.delete_many({"user_id": DEMO_USER_ID})
        workouts_col.delete_many({"user_id": DEMO_USER_ID})
        activity_col.delete_many({"user_id": DEMO_USER_ID})
        ach_col.delete_many({"user_id": DEMO_USER_ID})
        squads_col.delete_many({"squad_id": DEMO_SQUAD_ID})
        missions_col.delete_many({"mission_id": DEMO_MISSION_ID})

    now = datetime.now(timezone.utc)

    # Demo user profile: Maya, 21, beginner college student
    demo_user = {
        "user_id": DEMO_USER_ID,
        "name": "Maya Lin",
        "age": 21,
        "fitness_level": "beginner",
        "goals": ["general_fitness", "strength"],
        "available_time": 20,
        "equipment": "none",
        "preferred_days": ["Mon", "Wed", "Fri", "Sat"],
        "activity_level": "lightly_active",
        "squad_id": DEMO_SQUAD_ID,
        "is_demo": True,
        "comeback_mode_simulated": False,
        "created_at": _iso_days_ago(16),
    }
    users_col.insert_one(demo_user)

    # Completed workouts across the past week (gives realistic chart & 3-day streak)
    demo_history = [
        (
            "wk-demo-1",
            "Beginner Full Body",
            20,
            "Beginner",
            4,
            "just_right",
            [
                ("Jumping Jacks", 2, "30 seconds", 25, "Full Body Cardio", "Warms up shoulders and gets blood flowing."),
                ("Bodyweight Squats", 3, "12 reps", 40, "Legs & Glutes", "Keep heels down and chest proud."),
                ("Wall Push-ups", 2, "10 reps", 35, "Chest & Arms", "Smooth controlled lowering."),
                ("Glute Bridges", 3, "12 reps", 35, "Glutes & Core", "Squeeze at the top for 1 second."),
            ],
        ),
        (
            "wk-demo-2",
            "Core & Posture Reset",
            15,
            "Gentle",
            2,
            "too_easy",
            [
                ("Cat-Cow Flow", 2, "45 seconds", 20, "Spine & Mobility", "Ease stiffness after studying."),
                ("Bird-Dog Reach", 2, "10 alternating reps", 30, "Core & Back", "Move slowly for balance."),
                ("Dead Bug", 2, "10 alternating reps", 30, "Deep Core", "Press lower back gently to mat."),
                ("Forearm Plank", 2, "25 seconds", 30, "Core", "Steady breathing throughout."),
            ],
        ),
        (
            "wk-demo-3",
            "Dorm Room Energy Flow",
            20,
            "Beginner",
            1,
            "just_right",
            [
                ("March in Place", 2, "40 seconds", 20, "Low-Impact Cardio", "Apartment-friendly warmup."),
                ("Reverse Lunges", 2, "8 reps each leg", 45, "Legs & Balance", "Gentle on knees with steady tempo."),
                ("Incline Push-ups", 2, "10 reps", 40, "Chest & Shoulders", "Hands on desk or sturdy chair."),
                ("Glute Bridges", 3, "12 reps", 35, "Glutes & Core", "Builds lower back stability."),
            ],
        ),
        (
            "wk-demo-4",
            "First Steps Mobility",
            15,
            "Gentle",
            0,
            "just_right",
            [
                ("World's Greatest Stretch", 2, "6 reps each side", 25, "Hips & Thoracic", "Fluid full-body opener."),
                ("Bodyweight Squats", 2, "10 reps", 40, "Legs & Glutes", "Focus on smooth rhythm."),
                ("Forearm Plank", 2, "20 seconds", 30, "Core", "Stop if lower back arches."),
                ("Cat-Cow Flow", 2, "45 seconds", 20, "Spine & Mobility", "Calm reset between classes."),
            ],
        ),
    ]

    for wid, title, dur, diff, days_ago, fb, ex_tuples in demo_history:
        completed_iso = _iso_days_ago(days_ago, hour=8 if days_ago > 0 else 7)
        workout_doc = {
            "workout_id": wid,
            "user_id": DEMO_USER_ID,
            "workout_title": title,
            "subtitle": "Logged as part of your starter week.",
            "duration": dur,
            "difficulty": diff,
            "equipment": "none",
            "warmup": WARMUP_TEMPLATES["none"],
            "exercises": [
                {
                    "exercise_id": f"ex-{wid}-{i}",
                    "name": name,
                    "sets": sets,
                    "reps": reps,
                    "rest_seconds": rest,
                    "muscle_group": grp,
                    "explanation": expl,
                    "completed": True,
                }
                for i, (name, sets, reps, rest, grp, expl) in enumerate(ex_tuples)
            ],
            "cooldown": COOLDOWN_TEMPLATES,
            "ai_note": "Demo session pre-populated so you can explore real charts and streak tracking.",
            "safety_reminder": SAFETY_REMINDER,
            "generated_by": "REPUBLIC Rule-Based Engine (Deterministic Fallback)",
            "generation_source": "deterministic_fallback",
            "is_comeback": False,
            "completed": True,
            "completed_at": completed_iso,
            "feedback": fb,
            "created_at": completed_iso,
        }
        workouts_col.insert_one(workout_doc)
        activity_col.insert_one(
            {
                "activity_id": f"act-{wid}",
                "user_id": DEMO_USER_ID,
                "workout_id": wid,
                "workout_title": title,
                "duration": dur,
                "xp_earned": 40 + (dur * 3) + 20,
                "activity_date": completed_iso,
            }
        )

    # Active today's workout ready to start immediately
    today_workout = {
        "workout_id": "wk-demo-today",
        "user_id": DEMO_USER_ID,
        "workout_title": "Beginner Full Body",
        "subtitle": "Zero-equipment movement tailored for a busy campus day.",
        "duration": 20,
        "difficulty": "Beginner",
        "equipment": "none",
        "warmup": WARMUP_TEMPLATES["none"],
        "exercises": [
            {
                "exercise_id": "ex-today-1",
                "name": "Jumping Jacks",
                "sets": 2,
                "reps": "30 seconds",
                "rest_seconds": 25,
                "muscle_group": "Full Body Cardio",
                "explanation": "Gently elevates your heart rate and warms up shoulders and hips.",
                "completed": False,
            },
            {
                "exercise_id": "ex-today-2",
                "name": "Bodyweight Squats",
                "sets": 3,
                "reps": "12 reps",
                "rest_seconds": 40,
                "muscle_group": "Legs & Glutes",
                "explanation": "Builds everyday lower-body strength. Keep heels grounded and chest tall.",
                "completed": False,
            },
            {
                "exercise_id": "ex-today-3",
                "name": "Wall Push-ups",
                "sets": 2,
                "reps": "10 reps",
                "rest_seconds": 35,
                "muscle_group": "Chest & Arms",
                "explanation": "A joint-friendly way to practice push-up form and upper-body control.",
                "completed": False,
            },
            {
                "exercise_id": "ex-today-4",
                "name": "Glute Bridges",
                "sets": 3,
                "reps": "12 reps",
                "rest_seconds": 35,
                "muscle_group": "Glutes & Core",
                "explanation": "Wakes up the glutes and supports healthy posture after sitting in lectures.",
                "completed": False,
            },
            {
                "exercise_id": "ex-today-5",
                "name": "Forearm Plank",
                "sets": 2,
                "reps": "20 seconds",
                "rest_seconds": 30,
                "muscle_group": "Core",
                "explanation": "Strengthens your midsection calmly. Breathe smoothly and keep ribs tucked.",
                "completed": False,
            },
        ],
        "cooldown": COOLDOWN_TEMPLATES,
        "ai_note": "Picked for your 20-minute window with zero equipment. Keeps legs, core, and posture balanced.",
        "safety_reminder": SAFETY_REMINDER,
        "generated_by": "REPUBLIC Rule-Based Engine (Deterministic Fallback)",
        "generation_source": "deterministic_fallback",
        "is_comeback": False,
        "completed": False,
        "completed_at": None,
        "feedback": None,
        "created_at": now.isoformat(),
    }
    workouts_col.insert_one(today_workout)

    # Demo Achievements
    for atype, days_ago in [
        ("first_rep", 4),
        ("squad_player", 2),
        ("first_week_complete", 0),
    ]:
        ach_col.insert_one(
            {
                "achievement_id": f"ach-demo-{atype}",
                "user_id": DEMO_USER_ID,
                "achievement_type": atype,
                "unlocked_at": _iso_days_ago(days_ago),
            }
        )

    # Demo Squad: Dawn Movers with 4 realistic students
    demo_mission = {
        "mission_id": DEMO_MISSION_ID,
        "squad_id": DEMO_SQUAD_ID,
        "mission_title": "THE 120-MINUTE SQUAD CHALLENGE",
        "target_minutes": 120,
        "completed_minutes": 92,
        "member_contributions": [
            {"user_id": DEMO_USER_ID, "name": "Maya Lin", "avatar_initials": "ML", "minutes": 30, "sessions": 2},
            {"user_id": "member-arjun", "name": "Arjun Mehta", "avatar_initials": "AM", "minutes": 26, "sessions": 2},
            {"user_id": "member-zoe", "name": "Zoe Alvarez", "avatar_initials": "ZA", "minutes": 21, "sessions": 1},
            {"user_id": "member-dev", "name": "Dev Patel", "avatar_initials": "DP", "minutes": 15, "sessions": 1},
        ],
        "start_date": _iso_days_ago(4),
        "end_date": (now + timedelta(days=3)).isoformat(),
        "status": "active",
    }
    missions_col.insert_one(demo_mission)

    demo_squad = {
        "squad_id": DEMO_SQUAD_ID,
        "squad_name": "Dawn Movers",
        "join_code": DEMO_JOIN_CODE,
        "mission_id": DEMO_MISSION_ID,
        "members": [
            {
                "user_id": DEMO_USER_ID,
                "name": "Maya Lin",
                "avatar_initials": "ML",
                "role": "Founder",
                "weekly_minutes": 30,
                "workouts_this_week": 2,
                "last_active": "Today",
            },
            {
                "user_id": "member-arjun",
                "name": "Arjun Mehta",
                "avatar_initials": "AM",
                "role": "Member",
                "weekly_minutes": 26,
                "workouts_this_week": 2,
                "last_active": "2h ago",
            },
            {
                "user_id": "member-zoe",
                "name": "Zoe Alvarez",
                "avatar_initials": "ZA",
                "role": "Member",
                "weekly_minutes": 21,
                "workouts_this_week": 1,
                "last_active": "Yesterday",
            },
            {
                "user_id": "member-dev",
                "name": "Dev Patel",
                "avatar_initials": "DP",
                "role": "Member",
                "weekly_minutes": 15,
                "workouts_this_week": 1,
                "last_active": "Yesterday",
            },
        ],
        "activity_feed": [
            {
                "activity_id": f"sa-{uuid.uuid4().hex[:6]}",
                "user_name": "Dev Patel",
                "message": "wrapped up a quick 15-min stretch break between labs.",
                "minutes": 15,
                "timestamp": _iso_days_ago(2, 18),
            },
            {
                "activity_id": f"sa-{uuid.uuid4().hex[:6]}",
                "user_name": "Zoe Alvarez",
                "message": "completed Dumbbell Upper Body (+21 min).",
                "minutes": 21,
                "timestamp": _iso_days_ago(1, 9),
            },
            {
                "activity_id": f"sa-{uuid.uuid4().hex[:6]}",
                "user_name": "Arjun Mehta",
                "message": "checked in for morning cardio (+16 min).",
                "minutes": 16,
                "timestamp": _iso_days_ago(0, 6),
            },
            {
                "activity_id": f"sa-{uuid.uuid4().hex[:6]}",
                "user_name": "Maya Lin",
                "message": "finished First Steps Mobility (+15 min).",
                "minutes": 15,
                "timestamp": _iso_days_ago(0, 7),
            },
        ],
        "created_at": _iso_days_ago(14),
    }
    squads_col.insert_one(demo_squad)

    return {"seeded": True, "demo_user_id": DEMO_USER_ID, "demo_squad_id": DEMO_SQUAD_ID}
