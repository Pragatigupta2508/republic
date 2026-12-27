import os
from functools import lru_cache
from typing import List
from dotenv import load_dotenv

load_dotenv()


class Settings:
    PROJECT_NAME: str = "REPUBLIC API"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    MONGO_URI: str = os.getenv("MONGO_URI", "").strip()
    MONGO_DB_NAME: str = os.getenv("MONGO_DB_NAME", "republic_db").strip() or "republic_db"

    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "none").strip().lower()
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip()
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
    OPENAI_BASE_URL: str = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").strip().rstrip("/")

    PORT: int = int(os.getenv("PORT", "8000"))
    LOCAL_DB_PATH: str = os.getenv(
        "LOCAL_DB_PATH",
        os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "republic_store.json"),
    )

    @property
    def cors_origins(self) -> List[str]:
        raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]

    @property
    def effective_ai_provider(self) -> str:
        """Returns active LLM provider only when both provider and key are configured."""
        if self.AI_PROVIDER == "gemini" and self.GEMINI_API_KEY:
            return "gemini"
        if self.AI_PROVIDER == "openai" and self.OPENAI_API_KEY:
            return "openai"
        if self.GEMINI_API_KEY and self.AI_PROVIDER in ("", "none", "auto"):
            return "gemini"
        if self.OPENAI_API_KEY and self.AI_PROVIDER in ("", "none", "auto"):
            return "openai"
        return "deterministic"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
