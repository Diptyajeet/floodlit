import { z } from 'zod';
import { service } from '@/lib/providers/service';
export const dynamic = 'force-dynamic';
const day = z.iso.date();
const query = z.object({ from: day, to: day }).refine((q) => q.from <= q.to && (Date.parse(q.to) - Date.parse(q.from)) / 86_400_000 <= 45, 'Ask for at most 45 days');
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams, q = query.safeParse({ from: p.get('from'), to: p.get('to') });
  if (!q.success) return Response.json({ error: 'Use from and to as dates, at most 45 days apart.' }, { status: 400 });
  return Response.json(await service().fixtures(q.data.from, q.data.to), { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=900, stale-while-revalidate=3600' } });
}
