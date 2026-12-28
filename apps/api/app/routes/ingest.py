from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.config import Settings, get_settings
from app.core.security import verify_github_webhook_signature
from app.db.repository import PortfolioRepository
from app.schemas.models import GitHubIngestRequest, IngestResponse
from app.services.dsa_analyzer import analyze_python_solution, detect_dsa_topic

router = APIRouter(prefix="/api/v1", tags=["ingest"])


@router.post("/ingest/dsa", response_model=IngestResponse)
async def ingest_dsa_commits(
    request: Request,
    payload: GitHubIngestRequest,
    settings: Settings = Depends(get_settings),
) -> IngestResponse:
    raw_body = await request.body()
    sig = request.headers.get("X-Hub-Signature-256")
    if not settings.github_webhook_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GitHub webhook secret is not configured.",
        )
    if not verify_github_webhook_signature(settings.github_webhook_secret, raw_body, sig):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid webhook signature.",
        )

    analyzed = []
    topics_seen: list[str] = []
    complexities: dict[str, str] = {}

    for commit in payload.commits:
        topic = detect_dsa_topic(commit.message, commit.python_code)
        complexity = analyze_python_solution(commit.python_code, commit.message)
        if topic not in topics_seen:
            topics_seen.append(topic)
        complexities[commit.sha] = complexity
        analyzed.append(
            {
                "sha": commit.sha,
                "date": commit.date,
                "name": commit.message,
                "topic": topic,
                "complexity": complexity,
                "url": commit.url,
            }
        )

    repo = PortfolioRepository(settings)
    repo.persist_dsa_commits(analyzed)

    return IngestResponse(
        status="ok",
        repo=payload.repo,
        processed=len(analyzed),
        topics_detected=topics_seen,
        complexities=complexities,
    )
