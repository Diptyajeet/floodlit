'use client';
import { Go } from '@/components/ui/Go';
import { useEffect, useRef } from 'react';
import { skyLine } from '@/lib/astro/sun';
import { matchViewAt } from '@/lib/display';
import { ago, clock, dayKey, shortDate } from '@/lib/football/time';
import type { Match } from '@/lib/football/types';
import type { FeedMeta } from '@/lib/providers/types';
import { Badge, Flag } from '@/components/ui/Emblem';
import { flagOf, type ClubMark } from '@/lib/emblem';
import { Share } from '@/components/ui/Share';
import { StateMark } from './MatchRow';

export interface Ground { id: string | null; name: string; city: string; lat: number; lng: number; tz?: string; capacity?: number; /** Country, for the flag. */ country?: string; /** Home clubs, shown when there is no match. */ clubs?: ClubMark[] }
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

export function sourceLine(m: Match, meta: FeedMeta | null, now: number, replay: boolean): string {
  if (replay) return `Replay of a recorded match from 19 September 2026.${m.score || !m.hasLiveData || ['scheduled', 'finished'].includes(m.status) ? '' : ' Goal times were not recorded for this one, so the score comes at full time.'}`;
  if (m.source === 'football-data') return `Scores from football-data.org. ${meta?.delayed ? 'Scores on the free plan are delayed.' : ''} Updated ${ago(m.updatedAt, now)}.`.replace('  ', ' ');
  const checked = m.updatedAt.slice(0, 10), old = (now - Date.parse(checked)) / 86_400_000 > 14;
  if (m.source === 'openligadb') return `${m.score ? 'Result' : 'Date and time'} from OpenLigaDB (ODbL), checked on ${shortDate(checked)}.`;
  return `Fixture list checked on ${shortDate(checked)}.${old ? ' That is over 14 days ago, so dates may have moved.' : ''}`;
}

export function Fixture({ m, at, tz, ahead, colours }: { m: Match; at: number; tz: string; ahead: boolean; colours: Record<string, string[]> }) {
  const v = matchViewAt(m, new Date(at), tz, ahead);
  const side = (t: Match['home'], where: string, n?: number) => (
    <div className="side"><Badge name={t.name} {...(colours[t.id] ? { colours: colours[t.id]! } : {})} />
      <span className="team">{t.name}<small>{where}{t.position ? ` · ${ordinal(t.position)} in the table` : ''}</small></span>
      {n !== undefined ? <span className="digits">{n}</span> : null}</div>);
  return (
    <article className="fixture" data-state={v.state}>
      <p className="status"><StateMark state={v.state} /><strong>{v.label}</strong>{m.rivalry ? <em>{m.rivalry}</em> : null}</p>
      <div className="sides" data-goal={v.goalFlash || undefined}>{side(m.home, m.venue.neutral ? 'Neutral ground' : 'Home', v.score ? v.sides?.home : undefined)}{side(m.away, m.venue.neutral ? 'Neutral ground' : 'Away', v.score ? v.sides?.away : undefined)}</div>
      {m.penalties && v.score ? <p className="note">{m.penalties.home}–{m.penalties.away} on penalties</p> : null}
      <dl className="facts">
        <div><dt>Kick-off</dt><dd>{m.kickoff ? <>{clock(m.kickoff, tz)} your time<br /><span>{clock(m.kickoff, m.venue.tz)} at the ground{dayKey(m.kickoff, tz) !== dayKey(m.kickoff, m.venue.tz) ? `, ${shortDate(dayKey(m.kickoff, m.venue.tz))}` : ''}</span></> : <>Time to be confirmed<br /><span>{shortDate(m.date)}. The date may still move.</span></>}</dd></div>
        <div><dt>Competition</dt><dd>{m.competition.name}<br /><span>{m.round ?? m.competition.country}</span></dd></div>
      </dl>
    </article>);
}

export function MatchCard({ ground, matches, next, at, now, tz, ahead, meta, replay, colours, trip, fall, onClose, onTrip }: {
  ground: Ground; matches: Match[]; next: Match | null; at: number; now: number; tz: string; ahead: boolean; meta: FeedMeta | null; replay: boolean; colours: Record<string, string[]>;
  trip: { km: number; from: string; shown: boolean } | null; fall: { low: boolean; go(): void } | null; onClose(): void; onTrip(): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, [ground.id, ground.name]);
  const v = matches[0]?.venue;
  return (
    <div className="card" role="dialog" aria-modal="false" aria-labelledby="card-title" tabIndex={-1} ref={ref} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <header><div><h2 id="card-title">{ground.name}</h2><p><Flag src={flagOf(ground.country)} />{ground.city}{ground.capacity ? ` · holds ${ground.capacity.toLocaleString('en-GB')}` : ''}</p></div><button type="button" className="icon" onClick={onClose} aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button></header>
      {matches.length ? matches.map((m) => <Fixture key={m.id} m={m} at={at} tz={tz} ahead={ahead} colours={colours} />) : <>{ground.clubs?.length ? <ul className="emblems">{ground.clubs.map((c) => <li key={c.name}><Badge {...c} /><span>{c.name}</span></li>)}</ul> : null}<p className="status"><StateMark state="dark" /><strong>No match on this day</strong></p></>}
      {!matches.length && next ? <p className="note">Next here in our fixture lists: {next.home.name} against {next.away.name}, {shortDate(next.kickoff ? dayKey(next.kickoff, tz) : next.date)}{next.kickoff ? ` at ${clock(next.kickoff, tz)}` : ', time to be confirmed'}.</p> : null}
      {v?.basis === 'city' ? <p className="note">Venue not confirmed. The match is placed at the city.</p> : null}
      {ground.tz ? <p className="sky">{skyLine(new Date(at), { ...ground, tz: ground.tz })}</p> : null}
      {trip ? <button type="button" className="trip" aria-pressed={trip.shown} onClick={onTrip}><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M3 13C12 1 28 1 37 13" /><circle cx="3" cy="13" r="2" /><circle cx="37" cy="13" r="2" /></svg><span>Away trip from {trip.from}: {Math.round(trip.km).toLocaleString('en-GB')} km</span></button> : null}
      {fall ? <button type="button" className="fly" aria-pressed={fall.low} onClick={fall.go}><svg viewBox="0 0 40 16" aria-hidden="true"><path d="M4 14V7l5-3v10M12 14V2h6v12M21 14V8h5v6M29 14V5l6 2v7M1 14h38" /></svg><span>{fall.low ? 'Back up to the globe' : 'Fly down to the real streets'}</span></button> : null}
      {ground.id || (matches[0] && !replay) ? <div className="actions">{ground.id ? <Go className="button" href={`/stadium/${ground.id}`}>Open the stadium page</Go> : null}{matches[0] && !replay ? <Share card={`/api/card/match/${encodeURIComponent(matches[0].id)}?day=${matches[0].date}`} link={`/?${new URLSearchParams({ at: `${(matches[0].kickoff ?? `${matches[0].date}T12:00`).slice(0, 16)}Z`, ...(ground.id ? { ground: ground.id } : {}) })}`} title={`${matches[0].home.name} against ${matches[0].away.name}`} /> : null}</div> : null}
      {matches[0] ? <p className="source">{sourceLine(matches[0], meta, now, replay)}</p> : null}
    </div>);
}
