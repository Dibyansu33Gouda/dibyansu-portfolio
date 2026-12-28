from __future__ import annotations

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.core.config import Settings, get_settings
from app.core.security import verify_internal_service_auth
from app.db.repository import PortfolioRepository
from app.schemas.models import ChatRequest, ChatResponse
from app.services.ai_router import run_copilot_chat, stream_copilot_events

router = APIRouter(prefix="/api/v1", tags=["chat"])


@router.post(
    "/chat",
    response_model=ChatResponse,
    dependencies=[Depends(verify_internal_service_auth)],
)
async def chat_endpoint(
    payload: ChatRequest,
    settings: Settings = Depends(get_settings),
) -> ChatResponse:
    repo = PortfolioRepository(settings)
    return await run_copilot_chat(payload, repo, settings)


@router.post(
    "/chat/stream",
    dependencies=[Depends(verify_internal_service_auth)],
)
async def chat_stream_endpoint(
    payload: ChatRequest,
    settings: Settings = Depends(get_settings),
) -> StreamingResponse:
    repo = PortfolioRepository(settings)
    return StreamingResponse(
        stream_copilot_events(payload, repo, settings),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
        },
    )
