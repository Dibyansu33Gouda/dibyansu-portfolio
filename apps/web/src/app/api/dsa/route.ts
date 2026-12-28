import { getDsaDashboard } from '@/lib/portfolio-service';
import { forceDynamicRoute } from '@/lib/dynamic-route';

export async function GET() {
  await forceDynamicRoute();
  try {
    const result = await getDsaDashboard();
    return Response.json(result, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  } catch (err) {
    console.error('Failed to fetch DSA dashboard:', err);
    return Response.json({ error: 'Failed to fetch DSA tracker' }, { status: 500 });
  }
}
