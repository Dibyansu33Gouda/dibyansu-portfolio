import { getDb, hasDatabaseUrl } from '@/db';
import { dsaCommits } from '@/db/schema';
import { invalidateCacheKeys } from '@/lib/ratelimit';
import { verifyGitHubWebhookSignature } from '@/lib/security';

interface GitHubWebhookCommit {
  id: string;
  message: string;
  timestamp?: string;
  url: string;
}

interface GitHubPushPayload {
  repository?: { full_name?: string };
  commits?: GitHubWebhookCommit[];
}

function inferTopicFromMessage(msg: string): string {
  const lowered = msg.toLowerCase();
  if (lowered.includes('binary search')) return 'Binary Search';
  if (lowered.includes('heap')) return 'Heaps';
  if (lowered.includes('linked list') || lowered.includes('dll')) return 'Linked List';
  if (lowered.includes('recursive') || lowered.includes('recursion')) return 'Recursion';
  return 'Arrays';
}

export async function POST(request: Request) {
  try {
    const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim() ?? '';
    if (!secret) {
      return Response.json(
        { error: 'GitHub webhook secret not configured' },
        { status: 503 },
      );
    }

    const rawBody = await request.text();
    const sigHeader = request.headers.get('x-hub-signature-256');
    if (!verifyGitHubWebhookSignature(secret, rawBody, sigHeader)) {
      return Response.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as GitHubPushPayload;
    const commits = Array.isArray(payload.commits) ? payload.commits : [];

    let upserted = 0;
    if (hasDatabaseUrl() && commits.length > 0) {
      const db = getDb();
      for (const c of commits.slice(0, 50)) {
        if (!c.id || !c.message || !c.url) continue;
        const commitDate = (c.timestamp ?? new Date().toISOString()).slice(0, 10);
        await db
          .insert(dsaCommits)
          .values({
            sha: c.id,
            commitDate,
            name: c.message.slice(0, 240),
            topic: inferTopicFromMessage(c.message),
            complexity: 'O(n)',
            url: c.url,
          })
          .onConflictDoNothing();
        upserted += 1;
      }
      await invalidateCacheKeys(['portfolio:dsa:dashboard', 'portfolio:bundle:all']);
    }

    return Response.json({
      ok: true,
      repo: payload.repository?.full_name ?? 'unknown',
      receivedCommits: commits.length,
      upserted,
    });
  } catch (err) {
    console.error('GitHub webhook error:', err);
    return Response.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
