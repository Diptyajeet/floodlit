'use client';
import type { Match } from '@/lib/football/types';
import type { MatchView } from '@/lib/football/stadiumState';
import { clock } from '@/lib/football/time';

export const stateWord: Record<MatchView['state'], string> = { dark: 'Dark', today: 'Later', warming: 'Soon', live: 'Live', 'in-progress': 'Under way', 'half-time': 'Half-time', finished: 'Ended', 'no-result': 'No result yet', postponed: 'Off', 'time-tbc': 'Time open' };
/** A tiny drawing of each state, so that colour is never the only sign. */
export function StateMark({ state }: { state: MatchView['state'] }) {
  return <span className="mark" data-state={state} aria-hidden="true"><i /><i /><i /><i /></span>;
}
export function MatchRow({ m, v, tz, onPick }: { m: Match; v: MatchView; tz: string; onPick?: (m: Match) => void }) {
  const time = m.kickoff ? clock(m.kickoff, tz) : 'TBC';
  const label = `${m.home.name} against ${m.away.name}, ${v.score ? `${v.score}, ` : ''}${v.label}, ${m.venue.name}, ${m.venue.city}`;
  const body = (<>
    <span className="row-time">{time}</span><StateMark state={v.state} />
    <span className="row-teams"><span>{m.home.name}</span><span>{m.away.name}</span></span>
    <span className="row-score" data-goal={v.goalFlash || undefined}>{v.sides && v.score ? <><span>{v.sides.home}</span><span>{v.sides.away}</span></> : null}</span>
    <span className="row-where"><span>{m.venue.name}{m.venue.stadiumId ? `, ${m.venue.city}` : ` (${m.venue.city})`}</span><span>{v.label}{m.rivalry ? ` · ${m.rivalry}` : ''}</span></span>
  </>);
  if (onPick) return <button type="button" className="row" onClick={() => onPick(m)} aria-label={label}>{body}</button>;
  return m.venue.stadiumId ? <a className="row" href={`/stadium/${m.venue.stadiumId}`} aria-label={label}>{body}</a> : <div className="row" role="group" aria-label={label}>{body}</div>;
}
