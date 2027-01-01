import type { Match } from './football/types';
import { importance, reachOf, regionalLeaders } from './football/importance';
import { matchView, stadiumState, type StadiumView } from './football/stadiumState';
import { clock } from './football/time';

export interface Group { key: string; matches: Match[]; view: StadiumView; total: number; minZoom: number; size: number; leader: boolean }
export const groupKey = (m: Match) => m.venue.stadiumId ?? `city:${m.venue.city}:${m.venue.lat}`;
/** Zoom at which each class of match appears. */
export const MIN_ZOOM = { space: 0, continent: 2, country: 3.1 } as const;

/** When looking ahead on the day bar, a fixture lights up at its time but nothing is claimed about play. */
export function viewAt(ms: readonly Match[], at: Date, tz: string, ahead: boolean): StadiumView {
  const v = stadiumState(ms, at, tz);
  if (ahead && v.match?.kickoff && (v.state === 'in-progress' || v.state === 'no-result' || v.state === 'warming')) {
    return { ...v, state: v.state === 'no-result' ? 'finished' : v.state, label: `Kicks off ${clock(v.match.kickoff, tz)}` };
  }
  return v;
}
export function matchViewAt(m: Match, at: Date, tz: string, ahead: boolean) { return ahead ? viewAt([m], at, tz, true) : matchView(m, at, tz); }

export function groupMatches(ms: readonly Match[], at: Date, tz: string, opt: { ahead: boolean; equal: boolean }): Group[] {
  const by = new Map<string, Match[]>();
  for (const m of ms) { const k = groupKey(m); const l = by.get(k); if (l) l.push(m); else by.set(k, [m]); }
  const leaders = regionalLeaders(ms);
  return [...by].map(([key, list]) => {
    const total = Math.max(...list.map((m) => importance(m).total)), leader = list.some((m) => leaders.has(m.id));
    return { key, matches: list, view: viewAt(list, at, tz, opt.ahead), total, leader, minZoom: opt.equal || leader ? 0 : MIN_ZOOM[reachOf(total)], size: opt.equal ? 11 : 6.5 + (total / 100) * 10 + (leader ? 1.5 : 0) };
  }).sort((a, b) => b.total - a.total || a.key.localeCompare(b.key));
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function headline(groups: readonly Group[], count: number, o: { today: boolean; ahead: boolean; dayLabel: string }): string {
  const on = groups.flatMap((g) => g.view).filter((v) => v.state === 'live' || v.state === 'half-time').length;
  const kicked = groups.filter((g) => g.view.state === 'in-progress').length;
  if (!o.ahead && on) return `${plural(on, 'match', 'matches')} in play`;
  if (!o.ahead && kicked) return `${plural(kicked, 'match', 'matches')} under way`;
  if (!count) return o.today ? 'No matches in our leagues today' : `No matches on ${o.dayLabel}`;
  return o.today ? `${plural(count, 'match', 'matches')} today` : `${plural(count, 'match', 'matches')} on ${o.dayLabel}`;
}
export const stateWord: Record<StadiumView['state'], string> = { dark: 'Dark', today: 'Later', warming: 'Soon', live: 'Live', 'in-progress': 'Under way', 'half-time': 'Half-time', finished: 'Ended', 'no-result': 'No result yet', postponed: 'Off', 'time-tbc': 'Time open' };
