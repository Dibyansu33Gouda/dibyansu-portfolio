import { forceDynamicRoute } from '@/lib/dynamic-route';
import { getPortfolioOverview } from '@/lib/portfolio-service';

export async function GET() {
  await forceDynamicRoute();
  try {
    const result = await getPortfolioOverview();
    return Response.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    console.error('Failed to load portfolio overview:', err);
    return Response.json({ error: 'Unable to load portfolio overview' }, { status: 500 });
  }
}
