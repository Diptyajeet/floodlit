import { clubById, stadiumById } from '@/lib/data';
import { addDays } from '@/lib/football/time';
import type { Match } from '@/lib/football/types';
import { distanceKm } from '@/lib/geo';
import { fileMatches, seasonEnd } from '@/lib/providers/file';
import { service } from '@/lib/providers/service';
export const dynamic = 'force-dynamic';
/** Everything a stadium page needs about its next matches, in one small answer. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!stadiumById.has(id)) return Response.json({ error: 'No such stadium.' }, { status: 404 });
  const today = new Date().toISOString().slice(0, 10), from = addDays(today, -40), to = addDays(today, 32), feed = await service().fixtures(from, to);
  const late = fileMatches(addDays(to, 1), seasonEnd), here = [...feed.matches.filter((m) => m.date >= addDays(today, -1)), ...late].filter((m) => m.venue.stadiumId === id).sort((a, b) => (a.kickoff ?? `${a.date}T99`).localeCompare(b.kickoff ?? `${b.date}T99`)).slice(0, 6);
  const season = [...fileMatches('2026-07-01', addDays(from, -1)), ...feed.matches].filter((m) => m.status === 'finished' && m.score);
  const teams = [...new Set(here.slice(0, 4).flatMap((m) => [m.home.id, m.away.id]))];
  const form = Object.fromEntries(teams.flatMap((t) => { const g = season.filter((m) => m.date >= from && (m.home.id === t || m.away.id === t)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5); return g.length >= 3 ? [[t, g.map((m) => { const d = (m.score!.home - m.score!.away) * (m.home.id === t ? 1 : -1); return d > 0 ? 'W' : d < 0 ? 'L' : 'D'; }).join('')]] : []; }));
  const met = (m: Match) => season.filter((x) => x.id !== m.id && [x.home.id, x.away.id].includes(m.home.id) && [x.home.id, x.away.id].includes(m.away.id)).slice(-2).map((x) => ({ date: x.date, home: x.home.name, away: x.away.name, score: x.score }));
  const extra = Object.fromEntries(here.map((m) => { const c = clubById.get(m.away.id), g = c?.stadiumId ? stadiumById.get(c.stadiumId) : null; return [m.id, { met: met(m), ...(g && g.id !== id ? { trip: { from: g.city ?? g.country, km: Math.round(distanceKm(g, m.venue)) } } : {}) }]; }));
  return Response.json({ matches: here, extra, form, meta: feed.meta, colours: Object.fromEntries(teams.flatMap((t) => { const c = clubById.get(t)?.colours; return c ? [[t, c]] : []; })) }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600' } });
}
