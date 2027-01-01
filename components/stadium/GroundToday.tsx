'use client';
import { useEffect, useState } from 'react';
import { Fixture, sourceLine } from '@/components/app/MatchCard';
import { skyLine } from '@/lib/astro/sun';
import { clock, dayKey, shortDate } from '@/lib/football/time';
import type { Match } from '@/lib/football/types';
import type { FeedMeta } from '@/lib/providers/types';
interface Answer { matches: Match[]; meta: FeedMeta; form: Record<string, string>; colours: Record<string, string[]>; extra: Record<string, { met: { date: string; home: string; away: string; score: { home: number; away: number } }[]; trip?: { from: string; km: number } }> }
/** The live part of a stadium page: today's match first, then the next ones. Absent when we have no fixtures here. */
export function GroundToday({ id, place }: { id: string; place: { lat: number; lng: number; tz: string; city: string } }) {
  const [a, setA] = useState<Answer | null>(null), [now, setNow] = useState(0), [tz, setTz] = useState('UTC'), [bad, setBad] = useState(false);
  useEffect(() => { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'); let on = true;
    const load = () => { setNow(Date.now()); if (!document.hidden) void fetch(`/api/ground/${id}`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((x: Answer) => { if (on) { setA(x); setBad(false); } }).catch(() => { if (on) setBad(true); }); };
    load(); const t = setInterval(load, 60_000); return () => { on = false; clearInterval(t); }; }, [id]);
  if (!now) return null;
  const today = dayKey(now, tz), on = (m: Match) => (m.kickoff ? dayKey(m.kickoff, tz) : m.date), here = a?.matches.filter((m) => on(m) === today) ?? [], next = a?.matches.filter((m) => on(m) > today).slice(0, 3) ?? [];
  return <div className="today">
    <p className="sky">{skyLine(new Date(now), place)}</p>
    {here.map((m) => { const x = a!.extra[m.id]; return <div key={m.id}><Fixture m={m} at={now} tz={tz} ahead={false} colours={a!.colours} />
      <ul className="bits">{x?.trip ? <li>{m.away.name} travel {x.trip.km.toLocaleString('en-GB')} km from {x.trip.from}, in a straight line.</li> : null}
        {[m.home, m.away].map((t) => (a!.form[t.id] ? <li key={t.id}>{t.name}, latest first: {[...a!.form[t.id]!].map((r) => ({ W: 'won', D: 'drew', L: 'lost' })[r]).join(', ')}.</li> : null))}
        {x?.met.map((g) => <li key={g.date}>Earlier this season: {g.home} {g.score.home}–{g.score.away} {g.away}, {shortDate(g.date)}.</li>)}</ul></div>; })}
    {next.length ? <section aria-labelledby="next"><h2 id="next">Next here</h2><ul className="next">{next.map((m) => <li key={m.id}><span>{shortDate(on(m))}<br />{m.kickoff ? clock(m.kickoff, tz) : 'Time open'}</span><b>{m.home.name}<br />{m.away.name}</b><small>{m.competition.name}{m.rivalry ? `, ${m.rivalry}` : ''}</small></li>)}</ul></section> : null}
    {a && (here[0] ?? next[0]) ? <p className="source">{sourceLine((here[0] ?? next[0])!, a.meta, now, false)} Times are yours.</p> : null}
    {bad && !a ? <p className="note" role="status">Matches here could not load. Trying again every minute.</p> : null}
  </div>;
}
