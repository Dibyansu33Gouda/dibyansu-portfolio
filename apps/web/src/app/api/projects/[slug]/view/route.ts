import { verifyHumanRequest } from '@/lib/bot-guard';
import { incrementProjectView } from '@/lib/portfolio-service';
import { checkRateLimit } from '@/lib/ratelimit';
import { extractClientIp, hashWithDailySalt } from '@/lib/security';

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const botCheck = await verifyHumanRequest();
    if (!botCheck.allowed) {
      return Response.json({ error: 'Access denied' }, { status: 403 });
    }

    const { slug } = await context.params;
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      return Response.json({ error: 'Invalid project slug' }, { status: 400 });
    }

    const ipHash = hashWithDailySalt(extractClientIp(request));
    const rl = await checkRateLimit({
      bucket: `proj-view:${slug}`,
      identifierHash: ipHash,
      maxRequests: 10,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return Response.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const updated = await incrementProjectView(slug);
    return Response.json(updated);
  } catch (err) {
    console.error('Error incrementing project view:', err);
    return Response.json({ error: 'Failed to update view counter' }, { status: 500 });
  }
}
