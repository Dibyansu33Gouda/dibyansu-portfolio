from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class StrictModel(BaseModel):
    """Base Pydantic V2 contract enforcing extra='forbid' on every request boundary."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    environment: str
    rag_role_configured: bool
    providers_configured: list[str]
    snapshot_chunks: int


class ChatMessageTurn(StrictModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1200)


class ChatRequest(StrictModel):
    query: str = Field(min_length=2, max_length=1000)
    history: list[ChatMessageTurn] = Field(default_factory=list, max_length=8)
    session_id: str = Field(default="anon", min_length=1, max_length=80)


class CitationItem(BaseModel):
    chunk_key: str
    source_type: str
    source_slug: str
    title: str
    score: float


class ChatResponse(BaseModel):
    answer: str
    provider: str
    model: str
    rag_mode: str
    citations: list[CitationItem]
    redirect_target: str | None = None
    latency_ms: int


class SandboxRequest(StrictModel):
    target_role: Literal[
        "Applied AI Engineer",
        "Backend Python / FastAPI Engineer",
        "Full-Stack Next.js Engineer",
        "Data / ML Pipeline Intern",
    ]
    current_skills: list[str] = Field(min_length=1, max_length=12)
    experience_level: Literal["student", "intern", "junior"] = "student"
    weekly_hours: int = Field(default=12, ge=2, le=60)


class RoadmapPhase(BaseModel):
    phase: str
    focus: str
    deliverable: str
    estimated_weeks: int = Field(ge=1, le=12)


class SandboxResponse(BaseModel):
    target_role: str
    provider: str
    schema_version: str = "pydantic-v2"
    readiness_score: int = Field(ge=0, le=100)
    matched_skills: list[str]
    skill_gaps: list[str]
    roadmap: list[RoadmapPhase]
    recommended_portfolio_project: str
    latency_ms: int


class GitHubCommitInput(StrictModel):
    sha: str = Field(min_length=7, max_length=64, pattern=r"^[a-fA-F0-9]+$")
    message: str = Field(min_length=1, max_length=300)
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    url: str = Field(min_length=12, max_length=300)
    python_code: str | None = Field(default=None, max_length=25_000)


class GitHubIngestRequest(StrictModel):
    repo: str = Field(min_length=3, max_length=120)
    commits: list[GitHubCommitInput] = Field(min_length=1, max_length=50)


class IngestResponse(BaseModel):
    status: Literal["ok"]
    repo: str
    processed: int
    topics_detected: list[str]
    complexities: dict[str, str]
