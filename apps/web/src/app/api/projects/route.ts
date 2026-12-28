import { getProjects } from '@/lib/portfolio-service';

export async function GET(request: Request) {
  const cat = new URL(request.url).searchParams.get('cat') ?? undefined;
  try {
    const result = await getProjects(cat);
    return Response.json(result, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  } catch (err) {
    console.error('Failed to fetch projects:', err);
    return Response.json({ error: 'Failed to fetch projects' }, { status: 500 });
  }
}
