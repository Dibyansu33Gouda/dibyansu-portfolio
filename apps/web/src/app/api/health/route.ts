import { hasDatabaseUrl } from '@/db';
import { hasUpstashRedis } from '@/lib/ratelimit';
import { getRenderApiBaseUrl, pingRenderHealth } from '@/lib/render-client';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const warmRender = url.searchParams.get('warm') === '1';

  let renderStatus: { reachable: boolean; status?: number } | undefined;
  if (warmRender) {
    renderStatus = await pingRenderHealth();
  }

  return Response.json({
    status: 'ok',
    service: 'dibyansu-portfolio-web',
    databaseConfigured: hasDatabaseUrl(),
    redisConfigured: hasUpstashRedis(),
    renderConfigured: Boolean(getRenderApiBaseUrl()),
    ...(renderStatus ? { renderWarmCheck: renderStatus } : {}),
  });
}
