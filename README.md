# REPUBLIC — AI-Powered Social Fitness & Habit-Building Platform

> **Every rep moves you forward.**

[![Live App](https://img.shields.io/badge/Live%20App-republic--woad.vercel.app-B7FF00?style=flat-square&labelColor=050706)](https://republic-woad.vercel.app)
[![Backend API](https://img.shields.io/badge/API-republic--api.onrender.com-B7FF00?style=flat-square&labelColor=050706)](https://republic-api.onrender.com/docs)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.12-101A10?style=flat-square&labelColor=050706)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React%2018-Vite%206-101A10?style=flat-square&labelColor=050706)](https://vite.dev)

---

## Live Links

- **Live Web App (public, no login required):** https://republic-woad.vercel.app
- **Backend API (Render):** https://republic-api.onrender.com
- **Interactive API Docs (Swagger UI):** https://republic-api.onrender.com/docs
- **Health & Engine Transparency Endpoint:** https://republic-api.onrender.com/api/health
- **GitHub Repository:** https://github.com/Pragatigupta2508/republic

> **Note:** On Render's free tier, the backend sleeps after ~15 minutes of inactivity, so the first request after idle may take ~30–50 seconds to wake up.

---

## Problem Statement

College students and young adults (18–25) who are new to fitness struggle with consistency because traditional trackers feel generic, lonely, and punishing:

- **Generic plans** ignore dorm spaces, limited equipment, and variable schedules.
- **Solo accountability** makes skipping easy when deadlines pile up.
- **All-or-nothing streaks** turn a few missed days into guilt and drop-off.

**REPUBLIC** pairs **adaptive, beginner-friendly workouts** with **collaborative squad missions** and **forgiving Comeback Mode** so showing up feels approachable, social, and sustainable.

---

## Core Features

1. **Instant Demo Mode (Zero Login Wall):** One tap on **Explore Demo (Instant Access)** loads Maya Lin's starter profile, 2-week workout history, **Dawn Movers** squad (`REP120`), active **120-Minute Squad Challenge**, and Comeback Mode preview.
2. **Onboarding (3 short steps):** Captures name, age, experience level, goals, available duration (`10 / 20 / 30 / 45 min`), equipment (`none / dumbbells / full_gym`), preferred days, and activity level.
3. **Home Dashboard:** Personalized greeting, Today's Workout hero card, forgiving streak counter, weekly goal ring, squad mission preview, and Comeback Mode alert banner when inactive.
4. **Adaptive Workouts:** Live session timer with pause/resume, interactive exercise checklist, warm-up & cooldown accordions, safety reminders, **Adjust My Plan** modal (time, equipment, energy), and post-workout feedback (`too_easy / just_right / challenging`).
5. **Workout Completion:** Celebration screen displaying XP earned, streak status, automatic squad mission minutes added, and newly unlocked achievement badges.
6. **Squads & Collaborative Missions:** Create squads, join with invite code (demo: `REP120`), view team activity, contribute active minutes directly, celebrate mission completion (`120 / 120 min`), and launch new weekly missions.
7. **Comeback Mode:** Guilt-free recovery screen (*"Hey, it's okay. Progress isn't a straight line."*) with adjusted schedule, gentle 10–15 min restart session, and a reviewer **Demo Inactivity Toggle**.
8. **Progress & Achievements:** XP & level bar, Recharts 7-day active-minute bar chart, workout history, and 6 unlockable milestone badges.
9. **Profile & Engine Transparency:** Editable training preferences, personal stats, live AI/database status disclosure, and **Reset Demo Data**.

---

## Architecture Overview

```mermaid
flowchart LR
  U["Reviewer / Student (Mobile or Desktop Browser)"] --> V["Vercel CDN (React 18 + Vite + Tailwind + Recharts)"]
  V -->|"HTTPS REST API (VITE_API_URL)"| R["Render Web Service (FastAPI + Pydantic v2)"]
  R --> AI["AI Personalization Service (ai_engine.py)"]
  AI -->|"Active Now (AI_PROVIDER=none)"| FB["Deterministic Rule-Based Fallback Engine"]
  AI -.->|"Optional when key set"| LLM["Gemini / OpenAI-Compatible API"]
  R --> DB["PyMongo Database Adapter"]
  DB -->|"Active Now (MONGO_URI unset)"| JSON["Local JSON Store (republic_store.json)"]
  DB -.->|"Optional when MONGO_URI set"| ATLAS["MongoDB Atlas"]
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, React Router 6, Lucide React, Recharts, Axios |
| **Backend** | Python 3.12.7, FastAPI, Pydantic v2, Uvicorn, HTTPX |
| **Database Layer** | PyMongo adapter with automatic local JSON fallback store |
| **AI Service** | Provider-agnostic engine (`gemini` / `openai` / `deterministic_fallback`) with Pydantic JSON validation |
| **Hosting** | Vercel (Frontend), Render Free Blueprint (Backend), GitHub (Source) |
| **Design System** | Mobile-first `430px` shell · `#050706` background · `#101A10` glow · `#0E1410→#151F16` cards · `#B7FF00` accent · Manrope |

---

## Screenshots

Genuine mobile-viewport (`390×844`) screenshots captured from the live deployed app (`https://republic-woad.vercel.app`) are included in the submission folder under `Screenshots/`:

- `01_welcome.png` — Welcome & Instant Demo entry
- `02_home.png` — Home Dashboard & Dawn Movers preview
- `03_workout.png` — Interactive AI Personalized Workout
- `04_adapt_modal.png` — Real-time *Adjust My Plan* modal
- `05_complete.png` — Workout Completion Celebration
- `06_progress.png` — Progress Dashboard, Recharts bar chart & XP
- `07_squads.png` — Squads (`Dawn Movers`, code `REP120`)
- `08_mission.png` — *The 120-Minute Squad Challenge*
- `09_comeback.png` — Forgiving Comeback Mode
- `10_profile.png` — Profile & *Engine Transparency*

---

## AI Implementation & Transparency (Honest Disclosure)

REPUBLIC separates workout personalization into a dedicated service (`backend/app/services/ai_engine.py`):

- **Currently Active in Production:** `AI_PROVIDER=none` → **deterministic, profile- and history-aware rule-based engine** that filters a 22-exercise library by equipment and fitness level, scores goals, penalizes recently repeated moves (`-3`), adapts volume from prior feedback (`too_easy` / `just_right` / `challenging`), and scales down intensity in Comeback Mode.
- **Ready for Live LLM:** `gemini` and `openai`-compatible callers with strict Pydantic schema validation (`StructuredAIWorkoutDraft`) are implemented and automatically fall back to deterministic rules if keys are absent or responses fail validation.
- **Always Disclosed:** Every workout and `GET /api/health` explicitly return `generation_source` (`llm_gemini`, `llm_openai`, or `deterministic_fallback`), surfaced in the UI under Workout header and **Profile → Engine Transparency**.
- **Safety:** General fitness guidance only — never diagnoses conditions, prescribes diets, or promises weight-loss outcomes.

---

## Project Structure

```text
republic/
├── frontend/
│   ├── src/
│   │   ├── components/   # BrandMark, LoadingState, ModalPortal, Toast, ProgressRing, BadgeIcon
│   │   ├── context/      # AppContext (session, demo bootstrap, refresh, toasts)
│   │   ├── layouts/      # MobileShell (430px centered shell + floating glass bottom nav)
│   │   ├── pages/        # All 9 product screens
│   │   ├── services/     # Axios API client (VITE_API_URL normalized)
│   │   └── utils/        # Date, label, and motivation formatters
│   ├── vercel.json       # SPA rewrites for React Router
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── api/          # users, workouts, ai, squads, missions, progress, demo
│   │   ├── core/         # config, logging
│   │   ├── database/     # PyMongo + local JSON fallback adapter
│   │   ├── models/       # Exercise library, achievements catalog, demo constants
│   │   ├── schemas/      # Pydantic request/response & LLM validation schemas
│   │   ├── services/     # ai_engine, workout_service, squad_service, progress_service, seed_service
│   │   └── main.py       # FastAPI entrypoint, CORS, seeding, /api/health
│   ├── requirements.txt
│   ├── Procfile
│   └── .env.example
├── render.yaml           # Render Free Blueprint config (Python 3.12.7)
└── README.md
```

---

## Local Setup

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

- API: `http://localhost:8000`
- Docs: `http://localhost:8000/docs`
- Health: `http://localhost:8000/api/health`

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- App: `http://localhost:5173` (proxies `/api` to `http://127.0.0.1:8000` in dev)

---

## Environment Variables

### Backend (`backend/.env` or Render env vars)

| Variable | Default | Purpose |
| --- | --- | --- |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origin(s) — production: `https://republic-woad.vercel.app` |
| `MONGO_URI` | *(empty)* | Optional MongoDB Atlas URI. Empty → local JSON store fallback |
| `MONGO_DB_NAME` | `republic_db` | MongoDB database name |
| `AI_PROVIDER` | `none` | `gemini`, `openai`, or `none` |
| `GEMINI_API_KEY` | *(empty)* | Optional backend-only Google Gemini API key |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini model ID |
| `OPENAI_API_KEY` | *(empty)* | Optional backend-only OpenAI-compatible key |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI-compatible model ID |
| `PYTHON_VERSION` | `3.12.7` | Runtime pinned in `render.yaml` |

### Frontend (`frontend/.env` or Vercel env vars)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | *(empty → Vite proxy)* | Deployed FastAPI base URL (`https://republic-api.onrender.com`) |

---

## Key REST API Endpoints

Full interactive schemas available at **https://republic-api.onrender.com/docs**:

- **Users:** `POST /api/users`, `GET /api/users/{user_id}`, `PUT /api/users/{user_id}`
- **Workouts:** `POST /api/workouts/generate`, `GET /api/workouts/{workout_id}`, `GET /api/workouts/user/{user_id}`, `POST /api/workouts/{workout_id}/complete`
- **AI Personalization:** `GET /api/ai/status`, `GET /api/ai/recommendations`, `POST /api/ai/generate-workout`, `POST /api/ai/adapt-workout`, `POST /api/ai/comeback-recommendation`
- **Squads & Missions:** `GET /api/squads`, `POST /api/squads`, `POST /api/squads/join`, `GET /api/squads/{squad_id}`, `POST /api/missions`, `GET /api/missions/{mission_id}`, `POST /api/missions/{mission_id}/contribute`
- **Progress & Demo:** `GET /api/progress/{user_id}`, `GET /api/achievements/{user_id}`, `GET /api/demo/bootstrap`, `POST /api/demo/reset`, `POST /api/demo/simulate-comeback/{user_id}`

---

## Current Limitations

- **Local JSON persistence on Render:** Because `MONGO_URI` is not yet configured, Render persists data to `backend/data/republic_store.json`, which resets on redeploy or free-tier disk refresh.
- **Deterministic AI fallback active:** Because `AI_PROVIDER=none` (no Gemini/OpenAI key configured), workout generation currently uses rule-based personalization rather than live LLM calls.
- **Render free-tier cold start:** Initial request after ~15 minutes idle can take ~30–50 seconds.
- **No user authentication or push reminders:** Designed for frictionless MVP/demo evaluation with browser-stored session IDs.

## Future Improvements

- Provision **MongoDB Atlas** and enable live **Gemini API** generation with latency/safety evaluations.
- Add lightweight auth (Google / magic link) and scheduled workout reminders.
- Add multi-week progressive plans, exercise form GIFs/cues, and structured user testing with college students.
