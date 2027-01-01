import { homeCard, matchCard, stadiumCard } from '@/lib/card';
import { stadiumById } from '@/lib/data';
import { addDays } from '@/lib/football/time';
import { service } from '@/lib/providers/service';
import { story } from '@/lib/stories';
export const dynamic = 'force-dynamic';
export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params, none = () => new Response('No such card.', { status: 404 });
  if (kind === 'site' && id === 'home') return homeCard();
  if (kind === 'stadium') { const s = stadiumById.get(id); if (!s) return none(); const t = story(id), cap = t?.capacity[0] ?? s.capacity; return stadiumCard({ name: s.name, where: [s.city, s.country].filter(Boolean).join(', '), ...(cap ? { capacity: cap } : {}), shape: t?.shape ?? { tiers: (cap ?? 0) > 45000 ? 2 : 1, roof: 'none', form: 'box', track: false } }); }
  if (kind === 'match') { const d = new URL(req.url).searchParams.get('day') ?? ''; if (!/^\d{4}-\d\d-\d\d$/.test(d) || Number.isNaN(Date.parse(d))) return none(); const m = (await service().fixtures(addDays(d, -1), addDays(d, 1))).matches.find((x) => x.id === decodeURIComponent(id)); return m ? matchCard(m, Date.now()) : none(); }
  return none();
}
