'use client';
import { useEffect, useMemo, useState } from 'react';
import { MatchList } from '@/components/app/MatchList';
import { useFeed } from '@/components/app/useFeed';
import { plural } from '@/lib/display';
import { addDays, clock, dayKey, longDate, shortDate } from '@/lib/football/time';
import { matchesForDay } from '@/lib/football/stadiumState';
import { distanceKm } from '@/lib/geo';
import { useClubs } from './ClubPicker';
import { setAddress } from '@/lib/address';
export function Matches({ lastDay }: { lastDay: string }) {
  const [b, setB] = useState<{ tz: string; day: string } | null>(null);
  useEffect(() => { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', d = new URLSearchParams(location.search).get('day'); setB({ tz, day: d && /^\d{4}-\d\d-\d\d$/.test(d) ? d : dayKey(Date.now(), tz) }); }, []);
  return b ? <Ready tz={b.tz} first={b.day} lastDay={lastDay} /> : <p className="note hold" role="status">Finding matches…</p>;
}
function Ready({ tz, first, lastDay }: { tz: string; first: string; lastDay: string }) {
  const [day, setDay] = useState(first), [now, setNow] = useState(() => Date.now()), [comp, setComp] = useState(''), clubs = useClubs(); const today = dayKey(now, tz);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  const feed = useFeed('real', day, now, now), ahead = false;
  const all = useMemo(() => matchesForDay(feed.matches, day, tz, new Date(now)), [feed.matches, day, tz, now]), comps = useMemo(() => [...new Map(all.map((m) => [m.competition.id, m.competition])).values()].sort((a, b) => a.name.localeCompare(b.name)), [all]);
  const shown = comp && comps.some((c) => c.id === comp) ? all.filter((m) => m.competition.id === comp) : all;
  const go = (d: string) => { setDay(d); setAddress(d === today ? '/matches' : `/matches?day=${d}`); };
  const end = addDays(today, 7), trips = useMemo(() => { if (!clubs) return []; return feed.matches.filter((m) => { const d = m.kickoff ? dayKey(m.kickoff, tz) : m.date; return d >= today && d < end && !['postponed', 'cancelled'].includes(m.status); }).flatMap((m) => { const a = clubs[m.away.id]; return a ? [{ m, from: a.city, km: distanceKm({ lat: a.at[0], lng: a.at[1] }, m.venue) }] : []; }).sort((a, b) => b.km - a.km).slice(0, 6); }, [clubs, feed.matches, today, end, tz]);
  const old = feed.matches.find((m) => m.source !== 'football-data')?.updatedAt.slice(0, 10);
  return <>
    <div className="day-pick"><button type="button" className="ghost" onClick={() => go(addDays(day, -1))} disabled={day <= '2026-08-01'} aria-label="The day before"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4l-6 6 6 6" /></svg></button>
      <div className="field"><label htmlFor="day">Day</label><input id="day" type="date" value={day} min="2026-08-01" max={lastDay} onChange={(e) => { if (/^\d{4}-\d\d-\d\d$/.test(e.target.value)) go(e.target.value); }} /></div>
      <button type="button" className="ghost" onClick={() => go(addDays(day, 1))} disabled={day >= lastDay} aria-label="The day after"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4l6 6-6 6" /></svg></button>
      <button type="button" className="now" onClick={() => go(today)} disabled={day === today}>Today</button>
      <div className="field grow"><label htmlFor="comp">Competition</label><select id="comp" value={comp} onChange={(e) => setComp(e.target.value)}><option value="">All competitions</option>{comps.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.country}</option>)}</select></div></div>
    <div className="split"><section className="hold" aria-labelledby="on-day"><h2 id="on-day">{longDate(day)}</h2><p className="note" role="status">{!feed.loaded ? (feed.failed ? 'Matches could not load. Trying again by itself.' : 'Loading…') : shown.length ? `${plural(shown.length, 'match', 'matches')}. Times are yours.` : 'No matches in our leagues on this day.'}</p>
      {shown.length ? <MatchList matches={shown} at={now} tz={tz} ahead={ahead} /> : null}{old ? <p className="source">Leagues without a live source come from fixture lists checked on {shortDate(old)}. Dates may have moved since.{shown.some((m) => m.source === 'openligadb') ? <> Some results and dates: <a href="https://www.openligadb.de">OpenLigaDB</a>, <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>.</> : null}</p> : null}</section>
      <section aria-labelledby="trips"><h2 id="trips">Longest trips, next seven days</h2>{trips.length ? <ol className="trips">{trips.map(({ m, from, km }) => <li key={m.id}><a href={`/?trip=1&at=${new Date(m.kickoff ?? `${m.date}T12:00:00Z`).toISOString().slice(0, 16)}Z${m.venue.stadiumId ? `&ground=${m.venue.stadiumId}` : ''}`}><b>{Math.round(km).toLocaleString('en-GB')} km</b><span>{m.away.name} from {from} to {m.venue.city}</span><small>Against {m.home.name}, {shortDate(m.kickoff ? dayKey(m.kickoff, tz) : m.date)}{m.kickoff ? `, ${clock(m.kickoff, tz)}` : ''}</small></a></li>)}</ol> : <p className="note">{feed.loaded ? 'No matches in the next seven days.' : 'Loading…'}</p>}<p className="note">Straight lines from the home city of the away club to the ground. Choose one to see it on the globe.</p></section></div></>;
}
