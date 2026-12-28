import { getCertifications } from '@/lib/portfolio-service';

export async function GET(request: Request) {
  const cat = new URL(request.url).searchParams.get('cat') ?? undefined;
  try {
    const result = await getCertifications(cat);
    return Response.json(result, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' },
    });
  } catch (err) {
    console.error('Failed to fetch certifications:', err);
    return Response.json({ error: 'Failed to fetch certifications' }, { status: 500 });
  }
}
