from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import verify_internal_service_auth
from app.schemas.models import SandboxRequest, SandboxResponse
from app.services.ai_router import run_career_sandbox

router = APIRouter(prefix="/api/v1", tags=["sandbox"])


@router.post(
    "/sandbox",
    response_model=SandboxResponse,
    dependencies=[Depends(verify_internal_service_auth)],
)
async def sandbox_endpoint(
    payload: SandboxRequest,
    settings: Settings = Depends(get_settings),
) -> SandboxResponse:
    return await run_career_sandbox(payload, settings)
