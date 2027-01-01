'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MatchList } from '@/components/app/MatchList';
import { plural } from '@/lib/display';
import { clock, dayKey, longDate } from '@/lib/football/time';
import type { Match } from '@/lib/football/types';
import { CLUB_KEY, useStored } from '@/lib/useStored';
import { ClubPicker, useClubs } from './ClubPicker';
export function MyClub({ leagues }: { leagues: Record<string, { name: string; country: string }> }) {
  const [club, setClub, ready] = useStored<string | null>(CLUB_KEY, null), clubs = useClubs(), [ms, setMs] = useState<Match[] | null>(null), [bad, setBad] = useState(false), [tz, setTz] = useState('UTC');
  useEffect(() => { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'); }, []);
  useEffect(() => { setMs(null); setBad(false); if (!club) return; let on = true; void fetch(`/api/club/${club}`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((x: { matches: Match[] }) => { if (on) setMs(x.matches); }).catch(() => { if (on) setBad(true); }); return () => { on = false; }; }, [club]);
  if (!ready) return <p className="note">Loading…</p>; const c = club ? clubs?.[club] : null, n = ms?.[0];
  return <><div className="club-pick"><ClubPicker leagues={leagues} value={club} onPick={(id) => setClub(id || null)} />{club ? <button type="button" className="ghost" onClick={() => setClub(null)}>Forget my club</button> : null}</div>
    {bad ? <p className="note" role="status">The matches could not load. Choose the club again to retry.</p> : null}
    {c && ms ? <><section aria-labelledby="next-one"><h2 id="next-one">{n ? 'Next match' : c.n}</h2>{n ? <div className="next-one"><p className="result"><span>{n.home.name}</span><b>v</b><span>{n.away.name}</span></p><p>{longDate(n.kickoff ? dayKey(n.kickoff, tz) : n.date)}{n.kickoff ? `, ${clock(n.kickoff, tz)} your time` : ', time to be confirmed'}<br /><span className="note">{n.venue.name}, {n.venue.city}. {n.competition.name}.</span></p>
      <p className="actions"><Link className="button" href="/">Open the globe on it</Link><a className="ghost" href={`/api/club/${club}/calendar`} download>Calendar file (.ics)</a></p><p className="note">The calendar file holds {plural(ms.length, 'match', 'matches')} as the lists stand today. It does not update itself.</p></div> : <p>No more matches in our fixture lists this season.</p>}</section>
      {ms.length > 1 ? <section aria-labelledby="rest"><h2 id="rest">The season ahead</h2><div className="dated">{ms.slice(1).map((m) => <div key={m.id}><h3>{longDate(m.kickoff ? dayKey(m.kickoff, tz) : m.date)}</h3><MatchList matches={[m]} at={Date.now()} tz={tz} ahead={false} /></div>)}</div></section> : null}</> : club && !bad ? <p className="note" role="status">Loading the matches…</p> : null}</>;
}
