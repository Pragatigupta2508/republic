"""AI personalization service with strict Pydantic validation and deterministic fallback.

Supports real LLM calls via Gemini or any OpenAI-compatible API when credentials are
configured in backend environment variables. When no API key is configured (or if an
upstream call fails validation), it transparently falls back to a deterministic,
profile- and history-aware recommendation engine — clearly marking the source on every
response (`llm_gemini`, `llm_openai`, or `deterministic_fallback`).
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx
from pydantic import ValidationError

from app.core.config import get_settings
from app.core.logging_config import logger
from app.models.constants import (
    COOLDOWN_TEMPLATES,
    EXERCISE_LIBRARY,
    SAFETY_REMINDER,
    WARMUP_TEMPLATES,
)
from app.schemas.ai import StructuredAIWorkoutDraft
from app.schemas.workout import ExerciseItem, WarmupCooldownStep, WorkoutPlan


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _difficulty_label(fitness_level: str, energy_level: str, is_comeback: bool) -> str:
    if is_comeback or energy_level == "low":
        return "Gentle"
    if fitness_level == "intermediate" and energy_level == "high":
        return "Challenging"
    if fitness_level == "intermediate":
        return "Moderate"
    return "Beginner"


def _exercise_count_for_duration(duration: int, is_comeback: bool) -> int:
    if is_comeback or duration <= 12:
        return 4
    if duration <= 22:
        return 5
    if duration <= 35:
        return 6
    return 7


def _goal_title_map(primary_goal: str, is_comeback: bool, duration: int) -> Tuple[str, str]:
    if is_comeback:
        return (
            "Easy Restart Flow",
            f"A low-pressure {duration}-minute comeback session to rebuild rhythm.",
        )
    mapping = {
        "strength": (
            "Beginner Strength Builder",
            "Controlled compound moves to build everyday confidence.",
        ),
        "flexibility": (
            "Mobility & Reset Flow",
            "Unwind tight hips, spine, and shoulders at your own pace.",
        ),
        "weight_management": (
            "Energize & Move Circuit",
            "Steady, approachable movement designed to keep you feeling strong.",
        ),
        "general_fitness": (
            "Daily Full-Body Foundation",
            "Balanced movement across legs, core, and upper body.",
        ),
    }
    return mapping.get(primary_goal, mapping["general_fitness"])


def _select_deterministic_exercises(
    equipment: str,
    fitness_level: str,
    goals: List[str],
    duration: int,
    energy_level: str,
    is_comeback: bool,
    recent_names: List[str],
    focus: Optional[str] = None,
) -> List[ExerciseItem]:
    primary_goal = goals[0] if goals else "general_fitness"
    target_count = _exercise_count_for_duration(duration, is_comeback)

    # Filter compatible exercises
    pool = [
        ex
        for ex in EXERCISE_LIBRARY
        if equipment in ex["equipment"] and fitness_level in ex["levels"]
    ]
    if len(pool) < target_count:
        pool = [ex for ex in EXERCISE_LIBRARY if equipment in ex["equipment"]]

    def score(ex: Dict[str, Any]) -> int:
        s = 0
        if primary_goal in ex["goals"]:
            s += 4
        if any(g in ex["goals"] for g in goals[1:]):
            s += 2
        if focus and focus.lower() in ex["muscle_group"].lower():
            s += 5
        if is_comeback and ex["type"] == "time":
            s += 2
        if equipment == "dumbbells" and "Dumbbell" in ex["name"]:
            s += 3
        if equipment == "full_gym" and (
            "Machine" in ex["name"] or "Cable" in ex["name"] or "Lat" in ex["name"]
        ):
            s += 3
        # Slight penalty to reduce repetition of immediately prior session
        if ex["name"] in recent_names:
            s -= 3
        return s

    ranked = sorted(pool, key=score, reverse=True)
    # Pick diverse muscle groups where possible
    selected: List[Dict[str, Any]] = []
    seen_groups = set()
    for ex in ranked:
        if len(selected) >= target_count:
            break
        grp = ex["muscle_group"].split("&")[0].strip()
        if grp not in seen_groups:
            selected.append(ex)
            seen_groups.add(grp)
    if len(selected) < target_count:
        for ex in ranked:
            if len(selected) >= target_count:
                break
            if ex not in selected:
                selected.append(ex)

    items: List[ExerciseItem] = []
    for ex in selected:
        sets = ex["default_sets"]
        if is_comeback or energy_level == "low":
            sets = max(1, sets - 1)
        elif duration >= 35 and fitness_level == "intermediate":
            sets = min(4, sets + 1)
        rest = ex["rest_seconds"]
        if is_comeback or energy_level == "low":
            rest = min(60, rest + 10)
        items.append(
            ExerciseItem(
                exercise_id=f"ex-{uuid.uuid4().hex[:8]}",
                name=ex["name"],
                sets=sets,
                reps=ex["default_reps"],
                rest_seconds=rest,
                muscle_group=ex["muscle_group"],
                explanation=ex["explanation"],
                completed=False,
            )
        )
    return items


def _build_prompt(
    user: Dict[str, Any],
    duration: int,
    equipment: str,
    energy_level: str,
    recent_history: List[Dict[str, Any]],
    is_comeback: bool,
    days_missed: int,
    focus: Optional[str],
    feedback_note: Optional[str],
) -> str:
    last_titles = [w.get("workout_title", "") for w in recent_history[:3]]
    last_feedback = [w.get("feedback") for w in recent_history[:3] if w.get("feedback")]
    return (
        "You are REPUBLIC's supportive beginner-friendly fitness planner. "
        "Safety rules: Never diagnose, never make medical claims, never suggest extreme diets "
        "or dangerous exercises. Respond ONLY with strict JSON matching:\n"
        '{"workout_title": string, "subtitle": string, '
        '"difficulty": "Gentle"|"Beginner"|"Moderate"|"Challenging", '
        '"ai_note": string, '
        '"exercises": [{"name": string, "sets": int(1..4), "reps": string, '
        '"rest_seconds": int(20..90), "muscle_group": string, "explanation": string}]}\n\n'
        f"User profile: name={user.get('name')}, age={user.get('age')}, "
        f"level={user.get('fitness_level')}, goals={user.get('goals')}, "
        f"activity_level={user.get('activity_level')}.\n"
        f"Session constraints: duration={duration} min, equipment={equipment}, "
        f"energy={energy_level}, focus={focus or 'balanced'}, "
        f"is_comeback={is_comeback}, days_missed={days_missed}.\n"
        f"Recent workouts: {last_titles}. Recent feedback: {last_feedback}. "
        f"Extra note: {feedback_note or 'none'}.\n"
        "Include 4 to 6 approachable exercises suitable for the exact equipment listed."
    )


async def _call_gemini(prompt: str, api_key: str, model: str) -> Optional[Dict[str, Any]]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.6},
    }
    async with httpx.AsyncClient(timeout=18.0) as client:
        resp = await client.post(url, json=payload)
        resp.raise_for_status()
        data = resp.json()
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(text)


async def _call_openai(
    prompt: str, api_key: str, model: str, base_url: str
) -> Optional[Dict[str, Any]]:
    url = f"{base_url}/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "Return valid JSON only."},
            {"role": "user", "content": prompt},
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.6,
    }
    async with httpx.AsyncClient(timeout=18.0) as client:
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    text = data["choices"][0]["message"]["content"]
    return json.loads(text)


def _validate_and_normalize_exercises(raw_exercises: List[Dict[str, Any]]) -> List[ExerciseItem]:
    normalized: List[ExerciseItem] = []
    for item in raw_exercises[:7]:
        name = str(item.get("name", "")).strip()
        if not name:
            continue
        sets = max(1, min(5, int(item.get("sets", 2))))
        rest_seconds = max(15, min(120, int(item.get("rest_seconds", 35))))
        normalized.append(
            ExerciseItem(
                exercise_id=f"ex-{uuid.uuid4().hex[:8]}",
                name=name[:60],
                sets=sets,
                reps=str(item.get("reps", "10 reps"))[:30],
                rest_seconds=rest_seconds,
                muscle_group=str(item.get("muscle_group", "Full Body"))[:40],
                explanation=str(
                    item.get("explanation", "Move with calm control and steady breathing.")
                )[:180],
                completed=False,
            )
        )
    return normalized


async def generate_personalized_workout(
    user: Dict[str, Any],
    recent_workouts: List[Dict[str, Any]],
    available_time: Optional[int] = None,
    equipment: Optional[str] = None,
    energy_level: str = "normal",
    focus: Optional[str] = None,
    is_comeback: bool = False,
    days_missed: int = 0,
    feedback_note: Optional[str] = None,
) -> WorkoutPlan:
    settings = get_settings()
    duration = int(available_time or user.get("available_time") or 20)
    if is_comeback:
        duration = min(duration, 15)
    equip = equipment or user.get("equipment") or "none"
    level = user.get("fitness_level") or "beginner"
    goals = user.get("goals") or ["general_fitness"]
    primary_goal = goals[0] if goals else "general_fitness"

    provider = settings.effective_ai_provider
    raw_draft: Optional[Dict[str, Any]] = None
    source = "deterministic_fallback"
    generated_by = "REPUBLIC Rule-Based Engine (Deterministic Fallback)"

    if provider in ("gemini", "openai"):
        prompt = _build_prompt(
            user=user,
            duration=duration,
            equipment=equip,
            energy_level=energy_level,
            recent_history=recent_workouts,
            is_comeback=is_comeback,
            days_missed=days_missed,
            focus=focus,
            feedback_note=feedback_note,
        )
        try:
            if provider == "gemini":
                candidate = await _call_gemini(prompt, settings.GEMINI_API_KEY, settings.GEMINI_MODEL)
                if candidate:
                    validated = StructuredAIWorkoutDraft.model_validate(candidate)
                    raw_draft = validated.model_dump()
                    source = "llm_gemini"
                    generated_by = f"Gemini ({settings.GEMINI_MODEL})"
            else:
                candidate = await _call_openai(
                    prompt,
                    settings.OPENAI_API_KEY,
                    settings.OPENAI_MODEL,
                    settings.OPENAI_BASE_URL,
                )
                if candidate:
                    validated = StructuredAIWorkoutDraft.model_validate(candidate)
                    raw_draft = validated.model_dump()
                    source = "llm_openai"
                    generated_by = f"OpenAI ({settings.OPENAI_MODEL})"
        except (httpx.HTTPError, json.JSONDecodeError, KeyError, ValidationError, ValueError) as exc:
            logger.warning(
                "LLM provider '%s' failed (%s). Using deterministic fallback engine.",
                provider,
                exc,
            )

    warmup = [WarmupCooldownStep(**step) for step in WARMUP_TEMPLATES.get(equip, WARMUP_TEMPLATES["none"])]
    cooldown = [WarmupCooldownStep(**step) for step in COOLDOWN_TEMPLATES]

    if raw_draft:
        exercises = _validate_and_normalize_exercises(raw_draft["exercises"])
        if len(exercises) >= 3:
            return WorkoutPlan(
                workout_id=f"wk-{uuid.uuid4().hex[:10]}",
                user_id=user["user_id"],
                workout_title=raw_draft["workout_title"],
                subtitle=raw_draft["subtitle"],
                duration=duration,
                difficulty=raw_draft["difficulty"],
                equipment=equip,
                warmup=warmup,
                exercises=exercises,
                cooldown=cooldown,
                ai_note=raw_draft["ai_note"],
                safety_reminder=SAFETY_REMINDER,
                generated_by=generated_by,
                generation_source=source,  # type: ignore[arg-type]
                is_comeback=is_comeback,
                completed=False,
                created_at=_utc_now_iso(),
            )

    # Deterministic fallback engine (history-aware & beginner-safe)
    recent_names: List[str] = []
    for w in recent_workouts[:2]:
        for ex in w.get("exercises", []):
            recent_names.append(ex.get("name", ""))

    last_feedback = next((w.get("feedback") for w in recent_workouts if w.get("feedback")), None)
    adjusted_energy = energy_level
    if last_feedback == "challenging" and energy_level == "normal":
        adjusted_energy = "low"
    elif last_feedback == "too_easy" and energy_level == "normal":
        adjusted_energy = "high"

    exercises = _select_deterministic_exercises(
        equipment=equip,
        fitness_level=level,
        goals=goals,
        duration=duration,
        energy_level=adjusted_energy,
        is_comeback=is_comeback,
        recent_names=recent_names,
        focus=focus,
    )
    title, subtitle = _goal_title_map(primary_goal, is_comeback, duration)
    if focus:
        title = f"{focus.title()} & Core Session"
    if equip == "dumbbells" and not is_comeback:
        title = f"Dumbbell {title}"
    elif equip == "full_gym" and not is_comeback:
        title = f"Gym {title}"

    note_parts = [
        f"Built for your {duration}-minute window using {equip.replace('_', ' ')} equipment."
    ]
    if is_comeback:
        note_parts.append(
            f"Since it has been {days_missed} day(s) since your last session, we dialed volume back so restarting feels easy."
        )
    elif last_feedback == "challenging":
        note_parts.append("Adjusted sets slightly lower based on your last 'challenging' feedback.")
    elif last_feedback == "too_easy":
        note_parts.append("Added fresh movement variety after your last session felt easy.")
    else:
        note_parts.append("Prioritized exercises you haven't done in your last couple of sessions.")

    return WorkoutPlan(
        workout_id=f"wk-{uuid.uuid4().hex[:10]}",
        user_id=user["user_id"],
        workout_title=title,
        subtitle=subtitle,
        duration=duration,
        difficulty=_difficulty_label(level, adjusted_energy, is_comeback),  # type: ignore[arg-type]
        equipment=equip,
        warmup=warmup,
        exercises=exercises,
        cooldown=cooldown,
        ai_note=" ".join(note_parts),
        safety_reminder=SAFETY_REMINDER,
        generated_by=generated_by,
        generation_source="deterministic_fallback",
        is_comeback=is_comeback,
        completed=False,
        created_at=_utc_now_iso(),
    )


def get_ai_status() -> Dict[str, Any]:
    settings = get_settings()
    active = settings.effective_ai_provider
    return {
        "active_provider": active,
        "using_external_llm": active in ("gemini", "openai"),
        "model": (
            settings.GEMINI_MODEL
            if active == "gemini"
            else settings.OPENAI_MODEL
            if active == "openai"
            else "deterministic-rules-v1"
        ),
        "description": (
            f"Connected to {active.title()} LLM with Pydantic JSON validation and deterministic fallback."
            if active in ("gemini", "openai")
            else "No external AI API key configured. Using REPUBLIC's transparent, profile- and history-aware deterministic fallback engine."
        ),
    }
