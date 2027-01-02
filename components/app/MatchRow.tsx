'use client';
import { Go } from '@/components/ui/Go';
import type { Match } from '@/lib/football/types';
import type { MatchView } from '@/lib/football/stadiumState';
import { Badge } from '@/components/ui/Emblem';
import { useClubs } from '@/components/pages/ClubPicker';
import { clock } from '@/lib/football/time';

/** A tiny drawing of each state, so that colour is never the only sign. */
export function StateMark({ state }: { state: MatchView['state'] }) {
  return <span className="mark" data-state={state} aria-hidden="true"><i /><i /><i /><i /></span>;
}
export function MatchRow({ m, v, tz, onPick }: { m: Match; v: MatchView; tz: string; onPick?: (m: Match) => void }) {
  const clubs = useClubs(), mark = (t: Match['home']) => { const c = clubs?.[t.id]?.c; return <Badge mini name={t.name} {...(c ? { colours: c } : {})} />; };
  const time = m.kickoff ? clock(m.kickoff, tz) : 'TBC';
  const body = (<>
    <span className="row-time">{time}</span><StateMark state={v.state} />
    <span className="row-teams"><span>{mark(m.home)}{m.home.name}</span><span className="sr"> against </span><span>{mark(m.away)}{m.away.name}</span></span>
    <span className="row-score" data-goal={v.goalFlash || undefined}>{v.sides && v.score ? <><span>{v.sides.home}</span><span className="sr"> to </span><span>{v.sides.away}</span></> : null}</span>
    <span className="row-where"><span>{m.venue.name}{m.venue.stadiumId ? `, ${m.venue.city}` : ` (${m.venue.city})`}</span><span>{v.label}{m.rivalry ? ` · ${m.rivalry}` : ''}</span></span>
  </>);
  if (onPick) return <button type="button" className="row" onClick={() => onPick(m)}>{body}</button>;
  return m.venue.stadiumId ? <Go className="row" href={`/stadium/${m.venue.stadiumId}`}>{body}</Go> : <div className="row">{body}</div>;
}
