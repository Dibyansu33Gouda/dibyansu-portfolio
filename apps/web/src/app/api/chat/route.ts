import { runEdgeChatFailover } from '@/lib/ai-failover';
import { verifyHumanRequest } from '@/lib/bot-guard';
import { checkRateLimit } from '@/lib/ratelimit';
import { postSignedToRender } from '@/lib/render-client';
import {
  chatRequestSchema,
  extractClientIp,
  hashWithDailySalt,
  sanitizeRedirectTarget,
} from '@/lib/security';

interface RenderChatResponse {
  answer: string;
  provider: string;
  model: string;
  rag_mode: string;
  citations: Array<{
    chunk_key: string;
    source_type: string;
    source_slug: string;
    title: string;
    score: number;
  }>;
  redirect_target: string | null;
  latency_ms: number;
}

export async function POST(request: Request) {
  try {
    const botCheck = await verifyHumanRequest();
    if (!botCheck.allowed) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    const ipHash = hashWithDailySalt(extractClientIp(request));
    const rl = await checkRateLimit({
      bucket: 'chat',
      identifierHash: ipHash,
      maxRequests: 20,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return Response.json(
        { error: 'Too many requests. Please wait a moment.' },
        { status: 429 },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: 'Invalid chat payload', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const t0 = Date.now();
    const renderRes = await postSignedToRender<RenderChatResponse>({
      path: '/api/v1/chat',
      payload: {
        query: parsed.data.query,
        history: parsed.data.history,
        session_id: parsed.data.sessionId,
      },
      timeoutMs: 8000,
    });

    if (renderRes.ok && renderRes.data) {
      return Response.json({
        ...renderRes.data,
        redirect_target: sanitizeRedirectTarget(renderRes.data.redirect_target),
        failover_used: false,
      });
    }

    // Fail over cleanly at the Vercel edge when Render is waking from free-tier sleep
    const failover = await runEdgeChatFailover(parsed.data.query);
    return Response.json({
      ...failover,
      latency_ms: Date.now() - t0,
    });
  } catch (err) {
    console.error('Chat BFF route error:', err);
    return Response.json({ error: 'Chat request failed' }, { status: 500 });
  }
}
