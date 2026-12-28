from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.db.repository import load_snapshot
from app.schemas.models import HealthResponse

router = APIRouter(prefix="/api/v1", tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    providers: list[str] = ["grounded_offline"]
    if settings.groq_api_key and not settings.groq_api_key.startswith("gsk_your"):
        providers.append("groq")
    if settings.gemini_api_key and not settings.gemini_api_key.startswith("AIza_your"):
        providers.append("gemini")

    snapshot = load_snapshot()
    return HealthResponse(
        status="ok",
        service="dibyansu-portfolio-api",
        environment=settings.app_env,
        rag_role_configured=bool(settings.database_rag_ro_url.startswith("postgres")),
        providers_configured=providers,
        snapshot_chunks=len(snapshot.get("chunks", [])),
    )
