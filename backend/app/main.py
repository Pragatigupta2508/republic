from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import ai, demo, missions, progress, squads, users, workouts
from app.core.config import get_settings
from app.core.logging_config import logger
from app.database.connection import db
from app.services.ai_engine import get_ai_status
from app.services.seed_service import seed_demo_data

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Starting %s v%s", settings.PROJECT_NAME, settings.VERSION)
    db.connect()
    seed_result = seed_demo_data(force_reset=False)
    logger.info("Demo seed check: %s (storage=%s)", seed_result, db.mode)
    yield
    db.close()
    logger.info("REPUBLIC API shut down cleanly")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=(
        "Backend REST API for REPUBLIC — AI-powered social fitness and habit-building platform. "
        "Combines personalized workouts, forgiving comeback mode, and collaborative squad missions."
    ),
    lifespan=lifespan,
)

cors_origins = settings.cors_origins
allow_all_origins = not cors_origins or "*" in cors_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all_origins else cors_origins,
    allow_credentials=not allow_all_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(workouts.router)
app.include_router(ai.router)
app.include_router(squads.router)
app.include_router(missions.router)
app.include_router(progress.router)
app.include_router(demo.router)


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "service": "republic-api",
        "version": settings.VERSION,
        "database_mode": db.mode,
        "ai": get_ai_status(),
    }


@app.get("/", tags=["System"])
def root():
    return {
        "name": "REPUBLIC",
        "tagline": "Every rep moves you forward.",
        "docs": "/docs",
        "health": "/api/health",
    }
