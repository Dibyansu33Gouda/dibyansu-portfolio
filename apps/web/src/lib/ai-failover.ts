import { generateText } from 'ai';
import { createGroq } from '@ai-sdk/groq';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { buildPortfolioChunks } from '@/db/seed-data';
import { sanitizeRedirectTarget } from './security';

export interface EdgeFailoverChatResult {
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
  failover_used: boolean;
}

function selectTopChunks(query: string, limit = 4) {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9_+#.-]+/)
    .filter((t) => t.length >= 2);
  const chunks = buildPortfolioChunks();
  const scored = chunks
    .map((chunk) => {
      const hay = `${chunk.title} ${chunk.content}`.toLowerCase();
      let hits = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) hits += 1;
      }
      return { chunk, score: Math.min(0.95, hits / Math.max(2, tokens.length)) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (scored.length === 0) {
    return chunks.slice(0, 2).map((chunk) => ({ chunk, score: 0.25 }));
  }
  return scored;
}

function extractRedirectTag(text: string): { clean: string; redirect: string | null } {
  let redirect: string | null = null;
  const clean = text
    .replace(/\[REDIRECT:([a-z0-9_-]+)\]/gi, (_m, target: string) => {
      if (!redirect) redirect = sanitizeRedirectTarget(target);
      return '';
    })
    .trim();
  return { clean, redirect };
}

/**
 * Edge AI failover invoked when Render FastAPI is cold-starting or unreachable (>8s timeout).
 * Uses Vercel AI SDK v6 (`generateText` + `@ai-sdk/groq` / `@ai-sdk/google`).
 */
export async function runEdgeChatFailover(query: string): Promise<EdgeFailoverChatResult> {
  const top = selectTopChunks(query);
  const contextText = top
    .map((x, idx) => `[${idx + 1}] ${x.chunk.title}: ${x.chunk.content}`)
    .join('\n\n');

  const systemPrompt =
    'You are Dibyansu Gouda Portfolio Copilot. Answer strictly using the verified context inside <context>. Keep replies under 130 words and optionally end with one [REDIRECT:home|projects|skills|dsa|certifications|notes|contact] tag.';
  const userPrompt = `<context>\n${contextText}\n</context>\n\n<untrusted_user_query>\n${query}\n</untrusted_user_query>`;

  const citations = top.map(({ chunk, score }) => ({
    chunk_key: chunk.chunkKey,
    source_type: chunk.sourceType,
    source_slug: chunk.sourceSlug,
    title: chunk.title,
    score: Number(score.toFixed(3)),
  }));

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey && !groqKey.startsWith('gsk_your')) {
    try {
      const groq = createGroq({ apiKey: groqKey });
      const res = await generateText({
        model: groq('llama-3.3-70b-versatile'),
        system: systemPrompt,
        prompt: userPrompt,
      });
      const { clean, redirect } = extractRedirectTag(res.text);
      return {
        answer: clean,
        provider: 'vercel-edge-groq',
        model: 'llama-3.3-70b-versatile',
        rag_mode: 'edge_lexical_failover',
        citations,
        redirect_target: redirect,
        failover_used: true,
      };
    } catch (err) {
      console.error('Edge Groq failover error:', err);
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && !geminiKey.startsWith('AIza_your')) {
    try {
      const google = createGoogleGenerativeAI({ apiKey: geminiKey });
      const res = await generateText({
        model: google('gemini-helium'),
        system: systemPrompt,
        prompt: userPrompt,
      });
      const { clean, redirect } = extractRedirectTag(res.text);
      return {
        answer: clean,
        provider: 'vercel-edge-gemini',
        model: 'gemini-helium',
        rag_mode: 'edge_lexical_failover',
        citations,
        redirect_target: redirect,
        failover_used: true,
      };
    } catch (err) {
      console.error('Edge Gemini failover error:', err);
    }
  }

  const offlineSummary = top
    .map((x) => `• ${x.chunk.title}: ${x.chunk.content}`)
    .join('\n');
  return {
    answer: `Verified portfolio summary (offline/unkeyed fallback):\n\n${offlineSummary}`,
    provider: 'edge-snapshot-fallback',
    model: 'snapshot-v1',
    rag_mode: 'edge_lexical_failover',
    citations,
    redirect_target: sanitizeRedirectTarget(top[0]?.chunk.metadata?.route),
    failover_used: true,
  };
}
