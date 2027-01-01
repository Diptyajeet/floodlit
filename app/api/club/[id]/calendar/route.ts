import { clubById } from '@/lib/data';
import { calendar } from '@/lib/calendar';
import { clubMatches } from '@/lib/clubMatches';
import { site } from '@/site.config';
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, c = clubById.get(id); if (!c) return new Response('No such club.', { status: 404 });
  return new Response(calendar(c.name, await clubMatches(id), site.url), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${id}.ics"`, 'Cache-Control': 'public, max-age=300' } });
}
