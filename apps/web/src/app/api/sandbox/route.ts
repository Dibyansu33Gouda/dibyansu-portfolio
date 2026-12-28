import { verifyHumanRequest } from '@/lib/bot-guard';
import { checkRateLimit } from '@/lib/ratelimit';
import { postSignedToRender } from '@/lib/render-client';
import { extractClientIp, hashWithDailySalt, sandboxRequestSchema } from '@/lib/security';

const ROLE_BASELINES: Record<string, string[]> = {
  'Applied AI Engineer': ['Python', 'FastAPI', 'Pydantic', 'RAG', 'LLM Eval', 'Next.js'],
  'Backend Python / FastAPI Engineer': ['Python', 'FastAPI', 'Postgres', 'Redis', 'Docker', 'Pytest'],
  'Full-Stack Next.js Engineer': ['TypeScript', 'Next.js', 'React', 'Postgres', 'Tailwind', 'API Security'],
  'Data / ML Pipeline Intern': ['Python', 'Pandas', 'NumPy', 'SQL', 'EDA', 'Vector DB'],
};

function buildDeterministicSandboxFallback(input: {
  target_role: string;
  current_skills: string[];
  experience_level: string;
  weekly_hours: number;
}) {
  const baseline = ROLE_BASELINES[input.target_role] ?? ['Python', 'FastAPI', 'Postgres'];
  const lowered = input.current_skills.map((s) => s.toLowerCase());
  const matched = baseline.filter((req) =>
    lowered.some((owned) => owned.includes(req.toLowerCase()) || req.toLowerCase().includes(owned)),
  );
  const gaps = baseline.filter((req) => !matched.includes(req));
  const ratio = matched.length / Math.max(1, baseline.length);
  const expBonus = input.experience_level === 'junior' ? 35 : input.experience_level === 'intern' ? 25 : 15;
  const readiness = Math.min(98, Math.max(28, Math.round(ratio * 65) + expBonus));
  const weeks = input.weekly_hours >= 15 ? 1 : 2;

  return {
    target_role: input.target_role,
    provider: 'edge_deterministic_fallback',
    schema_version: 'pydantic-v2',
    readiness_score: readiness,
    matched_skills: matched,
    skill_gaps: gaps,
    roadmap: [
      {
        phase: 'Phase 1 · Schema & Core Foundations',
        focus: `Close gaps in ${gaps.slice(0, 2).join(', ') || 'Production testing'}`,
        deliverable: 'Strict Pydantic V2 contract & benchmarked Python module',
        estimated_weeks: weeks,
      },
      {
        phase: 'Phase 2 · Grounded API Pipeline',
        focus: `Build async integration for ${input.target_role}`,
        deliverable: 'FastAPI + Neon Postgres service with unit coverage',
        estimated_weeks: weeks * 2,
      },
      {
        phase: 'Phase 3 · Deployment & Latency Proof',
        focus: 'Edge rate limiting, caching, and P95 telemetry',
        deliverable: 'Live Vercel + Render proof deployment',
        estimated_weeks: weeks,
      },
    ],
    recommended_portfolio_project: input.target_role.includes('AI')
      ? 'CareerCompass AI'
      : 'FIFA 2026 Player EDA',
    latency_ms: 4,
  };
}

export async function POST(request: Request) {
  try {
    const botCheck = await verifyHumanRequest();
    if (!botCheck.allowed) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    const ipHash = hashWithDailySalt(extractClientIp(request));
    const rl = await checkRateLimit({
      bucket: 'sandbox',
      identifierHash: ipHash,
      maxRequests: 15,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return Response.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const body = await request.json().catch(() => null);
    const parsed = sandboxRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: 'Invalid sandbox payload', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const renderRes = await postSignedToRender({
      path: '/api/v1/sandbox',
      payload: parsed.data,
      timeoutMs: 8000,
    });

    if (renderRes.ok && renderRes.data) {
      return Response.json(renderRes.data);
    }

    return Response.json(buildDeterministicSandboxFallback(parsed.data));
  } catch (err) {
    console.error('Sandbox BFF error:', err);
    return Response.json({ error: 'Sandbox execution failed' }, { status: 500 });
  }
}
