# REPUBLIC — AI-Powered Social Fitness & Habit-Building Platform

> **Every rep moves you forward.**

REPUBLIC is a mobile-first, dark-themed social fitness and habit-building web application designed for college students and young adults (18–25) who are beginning their fitness journey. It combines **AI-adaptive daily workouts**, **forgiving Comeback Mode**, and **collaborative squad missions** so fitness feels approachable, personal, social, and guilt-free.

---

## Product Highlights

- **Instant Demo Experience:** Click **Explore Demo (Instant Access)** on the welcome screen — no signup or external API keys required.
- **9 Complete Mobile-First Screens** (centered `430px` smartphone shell on desktop):
  1. **Onboarding** — Welcome screen + concise 3-step profile setup (name, age, experience, goals, duration, equipment, days, activity level).
  2. **Home Dashboard** — Greeting, daily motivation, Today's Workout hero card, streak counter, weekly goal ring, squad mission preview, and Comeback Mode alert banner when inactive.
  3. **AI Personalized Workout** — Live session timer with pause/resume, exercise completion toggles, warmup & cooldown accordions, safety note, honest AI engine badge, and real-time **Adjust My Plan** modal.
  4. **Workout Completion** — Celebration screen with XP earned, streak update, squad contribution, newly unlocked badges, and squad share action.
  5. **Squads** — Create squads, join by invite code (demo code: `REP120`), view member contributions, and browse the live squad activity feed.
  6. **Squad Missions** — Collaborative weekly challenges (e.g., *The 120-Minute Squad Challenge*) with collective progress, days/minutes remaining, direct contribution check-in, completion celebration, and ability to launch new missions.
  7. **Comeback Mode** — Zero-guilt restart flow (*"Hey, it's okay. Progress isn't a straight line."*), adjusted schedule, gentle 10–15 min restart workout, plus a reviewer **Demo Inactivity Toggle** to simulate 4 missed days.
  8. **Progress & Achievements** — XP level bar, Recharts weekly active-minute bar chart, workout completion history, and 6 unlockable milestone badges.
  9. **Profile & Settings** — Editable training preferences, personal stats, transparent AI & DB status panel, Reset Demo Data, and switch profile.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, React Router 6, Lucide React, Recharts, Axios |
| **Backend** | Python, FastAPI, Pydantic v2, Uvicorn, HTTPX |
| **Database** | MongoDB via PyMongo (with automatic thread-safe persistent JSON document fallback if `MONGO_URI` is unset/unreachable) |
| **AI Engine** | Configurable LLM provider (`gemini` or `openai`-compatible) with strict Pydantic JSON validation and an honest deterministic fallback engine |
| **Deployment** | Frontend → Vercel (`frontend/vercel.json`) · Backend → Render (`render.yaml`, `backend/Procfile`) · DB → MongoDB Atlas |

---

## Project Structure

```text
republic/
├── frontend/
│   ├── src/
│   │   ├── components/      # BrandMark, LoadingState, Toast, ProgressRing, BadgeIcon
│   │   ├── context/         # AppContext (session, demo bootstrap, refresh, toasts)
│   │   ├── layouts/         # MobileShell (430px desktop frame + glass bottom nav)
│   │   ├── pages/           # All 9 product screens
│   │   ├── services/        # Axios API client
│   │   └── utils/           # Formatting helpers
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json
│   ├── vite.config.js
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── api/             # users, workouts, ai, squads, missions, progress, demo
│   │   ├── core/            # config, logging
│   │   ├── database/        # MongoDB adapter + persistent local JSON store fallback
│   │   ├── models/          # Exercise library, achievements catalog, demo constants
│   │   ├── schemas/         # Pydantic request/response & LLM validation schemas
│   │   ├── services/        # ai_engine, workout_service, squad_service, progress_service, seed_service
│   │   └── main.py          # FastAPI entrypoint with lifespan seeding & CORS
│   ├── requirements.txt
│   ├── Procfile
│   └── .env.example
├── render.yaml
└── README.md
```

---

## AI Implementation & Honesty Note

REPUBLIC implements a dedicated personalization service (`backend/app/services/ai_engine.py`) rather than a generic chatbot:

- **Live LLM mode:** Set `AI_PROVIDER=gemini` with `GEMINI_API_KEY` (or `AI_PROVIDER=openai` with `OPENAI_API_KEY`) in `backend/.env`. Every model output is validated strictly against the Pydantic `StructuredAIWorkoutDraft` schema before being normalized and persisted.
- **Deterministic fallback mode:** When no API key is configured (or if an upstream call fails/returns invalid JSON), the backend transparently uses a history- and profile-aware rule-based engine considering fitness level, goals, available time, equipment, previous workout repetition, recent feedback (`too_easy` / `just_right` / `challenging`), and inactivity length.
- **Honest labeling:** Every workout and `/api/health` explicitly reports `generation_source` (`llm_gemini`, `llm_openai`, or `deterministic_fallback`) and displays it in the UI (Workout header badge and Profile → Engine Transparency).
- **Safety:** Includes non-medical general fitness reminders; never diagnoses health issues, recommends extreme diets, or promises weight-loss outcomes.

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
cp .env.example .env   # Optional: add MONGO_URI or GEMINI_API_KEY / OPENAI_API_KEY
uvicorn app.main:app --reload --port 8000
```

- API base: `http://localhost:8000`
- Interactive Swagger docs: `http://localhost:8000/docs`
- Health & status check: `http://localhost:8000/api/health`

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- App URL: `http://localhost:5173`
- In local dev, Vite proxies `/api` directly to `http://127.0.0.1:8000`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGO_URI` | No | *(empty)* | MongoDB Atlas/local URI. Empty triggers persistent local JSON fallback store (`backend/data/republic_store.json`). |
| `MONGO_DB_NAME` | No | `republic_db` | MongoDB database name. |
| `AI_PROVIDER` | No | `none` | `gemini`, `openai`, or `none`. |
| `GEMINI_API_KEY` | No | *(empty)* | Google Gemini API key (backend-only). |
| `GEMINI_MODEL` | No | `gemini-2.0-flash` | Gemini model ID. |
| `OPENAI_API_KEY` | No | *(empty)* | OpenAI-compatible API key (backend-only). |
| `OPENAI_MODEL` | No | `gpt-4o-mini` | OpenAI-compatible model ID. |
| `OPENAI_BASE_URL` | No | `https://api.openai.com/v1` | Override for compatible endpoints. |
| `CORS_ORIGINS` | No | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed frontend origins. |
| `PORT` | No | `8000` | Server port. |

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | Prod only | *(empty → uses Vite proxy)* | Deployed FastAPI base URL (e.g., `https://republic-api.onrender.com`). |

---

## Key REST API Endpoints

### Users
- `POST /api/users` — Create user profile from onboarding
- `GET /api/users/{user_id}` — Fetch profile
- `PUT /api/users/{user_id}` — Update training preferences

### Workouts
- `POST /api/workouts/generate` — Generate & persist a workout
- `GET /api/workouts/user/{user_id}` — List user workouts
- `GET /api/workouts/{workout_id}` — Fetch workout details
- `POST /api/workouts/{workout_id}/complete` — Complete workout, award XP, update streaks, unlock badges, and contribute minutes to active squad mission

### AI Personalization
- `GET /api/ai/status` — Active AI provider transparency info
- `GET /api/ai/recommendations?user_id=...` — Recent recommendations & comeback check
- `POST /api/ai/generate-workout` — Personalized workout generation
- `POST /api/ai/adapt-workout` — Adapt session for new duration, equipment, or energy
- `POST /api/ai/comeback-recommendation` — Forgiving restart plan after inactivity

### Squads & Missions
- `GET /api/squads` — List squads
- `POST /api/squads` — Create squad + initial weekly mission
- `POST /api/squads/join` — Join squad using invite code (e.g., `REP120`)
- `GET /api/squads/{squad_id}` — Enriched squad with members, feed, and active mission
- `GET /api/squads/{squad_id}/members` — Member list & contributions
- `POST /api/missions` — Launch a new weekly squad mission
- `GET /api/missions/{mission_id}` — Enriched mission progress
- `POST /api/missions/{mission_id}/contribute` — Log active minutes toward mission

### Progress, Achievements & Demo
- `GET /api/progress/{user_id}` — Streaks, XP/level, weekly chart series, history
- `GET /api/achievements/{user_id}` — All 6 badges with unlock state
- `GET /api/demo/bootstrap` — Seed (if needed) and load Maya Lin's demo profile
- `POST /api/demo/reset` — Reset demo data to clean starter state
- `POST /api/demo/simulate-comeback/{user_id}` — Toggle 4-day inactivity simulation

---

## Demo Walkthrough

1. Open `http://localhost:5173` and click **Explore Demo (Instant Access)**.
2. Explore **Home** (`Dawn Movers` squad mission at `92 / 120` min, Maya's `3-day` streak, today's `Beginner Full Body` workout).
3. Tap **Start Today's Workout** → try **Adapt** to switch duration/equipment/energy → check off exercises → **Finish Workout** → see XP, streak, and automatic squad contribution on the celebration screen.
4. Open **Progress** to view the live Recharts bar chart and unlocked achievements.
5. Open **Squads** → **Shared Mission** (`REP120`) → contribute extra minutes to hit `120 / 120` and see the completion celebration banner.
6. Visit **Comeback Mode** (via Home shortcut) → toggle **Simulate** to trigger the guilt-free banner on Home and start a gentle 12-minute restart session.
7. Visit **Profile** → verify Engine Transparency → click **Reset Demo Data** to restore the fresh starter state.

---

## Deployment Guide

### Backend on Render
1. Push repository to GitHub.
2. Create a new **Blueprint** on Render pointing to `render.yaml` (or create a Web Service with Root Directory `backend`).
3. Set `MONGO_URI` (MongoDB Atlas connection string), `CORS_ORIGINS` (your Vercel URL), and optionally `AI_PROVIDER` + API key.
4. Render automatically health-checks `/api/health`.

### Frontend on Vercel
1. Import the repo into Vercel and set **Root Directory** to `frontend`.
2. Add environment variable `VITE_API_URL=https://<your-render-service>.onrender.com`.
3. Deploy — `frontend/vercel.json` handles React Router SPA rewrites automatically.

---

## Database Collections (MongoDB)

- `users` (indexed on `user_id` unique)
- `workouts` (indexed on `workout_id` unique, `user_id + created_at`)
- `squads` (indexed on `squad_id` unique, `join_code` unique)
- `missions` (indexed on `mission_id` unique, `squad_id`)
- `activity_history` (indexed on `activity_id` unique, `user_id + activity_date`)
- `achievements` (indexed on `achievement_id` unique, `user_id`)
