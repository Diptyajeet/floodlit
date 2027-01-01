import { clubById } from '@/lib/data';
import { clubMatches } from '@/lib/clubMatches';
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!clubById.has(id)) return Response.json({ error: 'No such club.' }, { status: 404 });
  return Response.json({ matches: await clubMatches(id) }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=900, stale-while-revalidate=3600' } });
}
