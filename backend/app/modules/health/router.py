from fastapi import APIRouter

from app.core.dependencies import SettingsDep
from app.modules.health.schemas import AppInfoResponse, HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", source="backend")


@router.get("/info", response_model=AppInfoResponse)
def info(settings: SettingsDep) -> AppInfoResponse:
    return AppInfoResponse(name=settings.app_name, version=settings.app_version)
