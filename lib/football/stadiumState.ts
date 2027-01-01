import type { Match } from './types';
import { clock, dayKey } from './time';

export type LightState =
  | 'dark' | 'today' | 'warming' | 'live' | 'in-progress' | 'half-time'
  | 'finished' | 'no-result' | 'postponed' | 'time-tbc';

export interface MatchView {
  state: LightState;
  /** 0 to 1: how much of the floodlights are on. */
  intensity: number;
  label: string;
  /** Present only when a real (or labelled simulated) score may be shown. */
  score?: string;
  /** Scores per side, for large display. */
  sides?: { home: number; away: number };
  goalFlash: boolean;
}

const MIN = 60_000;
export const WARM_UP_MIN = 60;
export const NO_DATA_MIN = 135;
export const STALE_MIN = 10;
const GOAL_FLASH_MS = 2 * MIN;
const IN_PLAY = new Set(['live', 'half-time', 'extra-time', 'penalties']);

function scoreText(m: Match): string | undefined {
  if (!m.score) return undefined;
  const base = `${m.score.home}–${m.score.away}`;
  return m.penalties ? `${base} (${m.penalties.home}–${m.penalties.away} on penalties)` : base;
}

/**
 * What one match looks like at a given moment. Pure: the same input always gives the same answer.
 * The clock may say a match has kicked off, but only the data may say it is live, at half-time or over.
 */
export function matchView(m: Match, now: Date, tz: string): MatchView {
  const t = now.getTime();
  const base = { goalFlash: false };

  if (m.status === 'postponed') return { ...base, state: 'postponed', intensity: 0, label: 'Postponed' };
  if (m.status === 'cancelled') return { ...base, state: 'postponed', intensity: 0, label: 'Cancelled' };
  if (m.status === 'suspended') return { ...base, state: 'postponed', intensity: 0, label: 'Suspended', score: scoreText(m), sides: m.score };

  if (!m.kickoff) {
    if (m.status === 'finished' && m.score) return finished(m);
    return { ...base, state: 'time-tbc', intensity: 0.15, label: 'Time to be confirmed' };
  }

  const ko = Date.parse(m.kickoff);
  const minutesIn = (t - ko) / MIN;
  // Travelling back with the day bar: nothing that came after this moment is known yet.
  if (minutesIn < 0 && !IN_PLAY.has(m.status)) {
    if (minutesIn > -WARM_UP_MIN) {
      const left = Math.ceil(-minutesIn);
      return { ...base, state: 'warming', intensity: 0.3 + 0.6 * (1 - left / WARM_UP_MIN), label: `Kicks off in ${left} min` };
    }
    return { ...base, state: 'today', intensity: 0.4, label: `Kicks off ${clock(ko, tz)}` };
  }

  const ageMin = (t - Date.parse(m.updatedAt)) / MIN;
  if (IN_PLAY.has(m.status) && ageMin <= STALE_MIN) {
    const flash = !!m.goalAt && t - Date.parse(m.goalAt) >= 0 && t - Date.parse(m.goalAt) <= GOAL_FLASH_MS;
    const score = scoreText(m);
    if (m.status === 'half-time') return { state: 'half-time', intensity: 0.5, label: 'Half-time', score, sides: m.score, goalFlash: flash };
    const label = m.status === 'penalties' ? 'Penalty shoot-out'
      : m.status === 'extra-time' ? (m.minute ? `Extra time, ${m.minute}′` : 'Extra time')
      : m.minute ? `${m.minute}′` : 'In play';
    return { state: 'live', intensity: 1, label, score, sides: m.score, goalFlash: flash };
  }

  // A finished match viewed at a moment when it was still being played.
  if (m.status === 'finished' && m.score && minutesIn >= 105) return finished(m);

  if (minutesIn <= NO_DATA_MIN) {
    return { ...base, state: 'in-progress', intensity: 0.9, label: `Kicked off ${clock(ko, tz)}, no live score available` };
  }
  return { ...base, state: 'no-result', intensity: 0.2, label: 'Result not available yet' };
}

function finished(m: Match): MatchView {
  const how = m.penalties ? 'Full time, decided on penalties' : m.afterExtraTime ? 'Full time, after extra time' : 'Full time';
  return { state: 'finished', intensity: 0.3, label: how, score: scoreText(m), sides: m.score, goalFlash: false };
}

const PRIORITY: LightState[] = [
  'live', 'half-time', 'in-progress', 'warming', 'today', 'time-tbc', 'finished', 'no-result', 'postponed', 'dark',
];

export interface StadiumView extends MatchView { match: Match | null }

/** The state of a stadium on the selected day, from all of its matches that day. */
export function stadiumState(matches: readonly Match[], now: Date, tz = 'UTC'): StadiumView {
  let best: StadiumView = { state: 'dark', intensity: 0, label: 'No match on this day', goalFlash: false, match: null };
  for (const match of matches) {
    const v = matchView(match, now, tz);
    const d = PRIORITY.indexOf(v.state) - PRIORITY.indexOf(best.state);
    const sooner = d === 0 && best.match && v.state !== 'finished' && (match.kickoff ?? '~') < (best.match.kickoff ?? '~');
    if (d < 0 || sooner) best = { ...v, match };
  }
  return best;
}

/**
 * Matches that belong to a visitor's calendar day. On the current day this also keeps a
 * match that started before midnight and is still going.
 */
export function matchesForDay(all: readonly Match[], day: string, tz: string, now: Date): Match[] {
  const today = dayKey(now, tz) === day;
  return all.filter((m) => {
    if (!m.kickoff) return m.date === day;
    if (dayKey(m.kickoff, tz) === day) return true;
    if (!today) return false;
    const since = (now.getTime() - Date.parse(m.kickoff)) / MIN;
    if (since < 0) return false;
    if (IN_PLAY.has(m.status)) return (now.getTime() - Date.parse(m.updatedAt)) / MIN <= STALE_MIN;
    return since <= NO_DATA_MIN && m.status !== 'finished' && m.status !== 'postponed' && m.status !== 'cancelled';
  });
}
