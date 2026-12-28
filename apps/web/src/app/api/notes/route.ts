import { forceDynamicRoute } from '@/lib/dynamic-route';
import { getFieldNotes } from '@/lib/portfolio-service';

export async function GET() {
  await forceDynamicRoute();
  try {
    const result = await getFieldNotes();
    return Response.json(result, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' },
    });
  } catch (err) {
    console.error('Failed to fetch field notes:', err);
    return Response.json({ error: 'Failed to fetch notes' }, { status: 500 });
  }
}
