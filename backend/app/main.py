from fastapi import FastAPI

from app.core.config import get_settings
from app.modules.health.router import router as health_router

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    debug=settings.debug,
)

app.include_router(health_router, prefix="/api")
