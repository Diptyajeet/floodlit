import { service } from '@/lib/providers/service';
export const dynamic = 'force-dynamic';
export async function GET() {
  const { ttl, ...feed } = await service().live();
  return Response.json(feed, { headers: { 'Cache-Control': `public, max-age=0, s-maxage=${Math.min(ttl, feed.meta.state === 'ok' ? ttl : 60)}, stale-while-revalidate=60` } });
}
