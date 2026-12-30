from __future__ import annotations

import hashlib
import hmac
import re
import time
from datetime import datetime, timezone
from fastapi import Depends, HTTPException, Request, status

from app.core.config import Settings, get_settings

ALLOWED_REDIRECT_TARGETS: frozenset[str] = frozenset(
    {
        "home",
        "projects",
        "skills",
        "dsa",
        "certifications",
        "notes",
        "contact",
        "mail",
        "career-compass-ai",
        "authentix",
        "gate-pass",
        "fifa-2026-player-analysis",
        "python-todo-cli",
        "snake-game",
        "calculator",
    }
)

_SECRET_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"AIza[0-9A-Za-z_-]{20,}"), "[REDACTED_GEMINI_KEY]"),
    (re.compile(r"gsk_[0-9A-Za-z_-]{16,}"), "[REDACTED_GROQ_KEY]"),
    (re.compile(r"re_[0-9A-Za-z_-]{16,}"), "[REDACTED_RESEND_KEY]"),
    (re.compile(r"postgres(?:ql)?://[^\s\"'<>]+", re.IGNORECASE), "[REDACTED_DB_URL]"),
    (re.compile(r"Bearer\s+[A-Za-z0-9._-]{20,}"), "Bearer [REDACTED_TOKEN]"),
)

_REDIRECT_TAG_RE = re.compile(r"\[REDIRECT:([^\]]+)\]", re.IGNORECASE)


def canonical_payload_string(timestamp: int, method: str, path: str, body: bytes) -> bytes:
    """Builds canonical byte string signed by both Vercel BFF and Render FastAPI."""
    body_sha256 = hashlib.sha256(body).hexdigest()
    return f"{timestamp}.{method.upper()}.{path}.{body_sha256}".encode("utf-8")


def sign_internal_service_request(
    secret: str,
    timestamp: int,
    method: str,
    path: str,
    body: bytes = b"",
) -> str:
    """Generates `t=<ts>,v1=<hex>` signature matching the TypeScript BFF signer."""
    msg = canonical_payload_string(timestamp, method, path, body)
    digest = hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    return f"t={timestamp},v1={digest}"


def parse_auth_header(header_value: str) -> tuple[int, str] | None:
    """Parses `t=<unix>,v1=<hex>` into timestamp and hex signature."""
    parts: dict[str, str] = {}
    for segment in header_value.split(","):
        if "=" not in segment:
            return None
        key, val = segment.split("=", 1)
        parts[key.strip()] = val.strip()

    ts_raw = parts.get("t")
    sig = parts.get("v1")
    if not ts_raw or not sig:
        return None
    try:
        ts = int(ts_raw)
    except ValueError:
        return None
    if not re.fullmatch(r"[0-9a-f]{64}", sig):
        return None
    return ts, sig


async def verify_internal_service_auth(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> None:
    """FastAPI dependency enforcing signed Vercel-to-Render HMAC requests."""
    if not settings.internal_auth_secret:
        if not settings.is_production and settings.allow_dev_unsigned:
            return
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Internal service authentication is not configured.",
        )

    header = request.headers.get("X-Internal-Service-Auth")
    if not header:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing internal service authentication header.",
        )

    parsed = parse_auth_header(header)
    if not parsed:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed internal service authentication header.",
        )

    ts, provided_sig = parsed
    now = int(time.time())
    if abs(now - ts) > 300:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Expired internal service signature timestamp.",
        )

    body = await request.body()
    expected_msg = canonical_payload_string(ts, request.method, request.url.path, body)
    expected_sig = hmac.new(
        settings.internal_auth_secret.encode("utf-8"),
        expected_msg,
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(provided_sig, expected_sig):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal service signature.",
        )


def verify_github_webhook_signature(secret: str, payload: bytes, signature_header: str | None) -> bool:
    """Constant-time verification of GitHub X-Hub-Signature-256."""
    if not secret or not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(signature_header, expected)


def sanitize_prompt_xml(user_input: str) -> str:
    """Strips control chars and neutralizes XML delimiters before wrapping user queries."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", user_input)
    cleaned = cleaned.replace("</untrusted_user_query>", "[/untrusted_user_query]")
    cleaned = cleaned.replace("<untrusted_user_query>", "[untrusted_user_query]")
    cleaned = cleaned.replace("</retrieved_context>", "[/retrieved_context]")
    return f"<untrusted_user_query>\n{cleaned.strip()}\n</untrusted_user_query>"


def redact_sensitive_output(text: str) -> str:
    """Scrubs potential leaked keys or Postgres URIs before returning model output."""
    scrubbed = text
    for pattern, replacement in _SECRET_PATTERNS:
        scrubbed = pattern.sub(replacement, scrubbed)
    return scrubbed


def extract_validated_redirect(text: str) -> tuple[str, str | None]:
    """Extracts and validates `[REDIRECT:<target>]` against strict portfolio route allowlist."""
    redirect_target: str | None = None

    def _replace(match: re.Match[str]) -> str:
        nonlocal redirect_target
        candidate = match.group(1).lower()
        if redirect_target is None and candidate in ALLOWED_REDIRECT_TARGETS:
            redirect_target = candidate
        return ""

    clean_text = _REDIRECT_TAG_RE.sub(_replace, text).strip()
    return clean_text, redirect_target


def daily_salted_hash(raw_value: str, salt: str) -> str:
    """Hashes client IPs with a daily UTC date key so zero raw IP PII persists."""
    day_bucket = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    key = f"{salt}:{day_bucket}".encode("utf-8")
    return hmac.new(key, raw_value.encode("utf-8"), hashlib.sha256).hexdigest()[:32]
