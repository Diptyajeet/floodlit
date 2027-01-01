import type { Match } from '../football/types';
import type { Goal } from './file';

/** One recorded match: real teams, kick-off, half-time and final scores. Goal minutes only where they were recorded. */
export interface Recorded { match: Match; ht: [number, number] | null; goals: Goal[] | null }
export interface Recording { date: string; title: string; source: string; matches: Recorded[] }

const MIN = 60_000;
const HALF = 47, BREAK = 15, END = 47 + 15 + 49;

/** Plays a recorded match at a moment in time. Pure. Nothing is made up: unrecorded goal times leave the score out. */
export function replayMatch(r: Recorded, now: Date): Match {
  const { match, ht, goals } = r;
  const ko = Date.parse(match.kickoff!), into = (now.getTime() - ko) / MIN;
  const { score, penalties: _p, ...rest } = match;
  const base: Match = { ...rest, updatedAt: now.toISOString(), hasLiveData: true };
  if (into < 0) return { ...base, status: 'scheduled' };
  // A goal's moment on the clock: first-half stoppage time comes before the break.
  const when = ([, m, x]: Goal) => (m <= 45 ? Math.min(HALF - 0.01, m + x - 1) : HALF + BREAK + (m - 46) + x);
  const end = Math.max(END, ...(goals ?? []).map((g) => when(g) + 1));
  if (into >= end) return { ...base, status: 'finished', ...(score ? { score } : {}) };
  const timed = goals ?? (score && score.home + score.away === 0 ? [] : null);
  if (into >= HALF && into < HALF + BREAK) return { ...base, status: 'half-time', ...(ht ? { score: { home: ht[0], away: ht[1] } } : {}) };
  const second = into >= HALF + BREAK;
  const minute = Math.max(1, Math.min(second ? 90 : 45, Math.floor(second ? 46 + into - HALF - BREAK : into + 1)));
  if (!timed) return { ...base, status: 'live', minute };
  const done = timed.filter((g) => when(g) <= into), last = done.length ? Math.max(...done.map(when)) : null;
  return {
    ...base, status: 'live', minute, score: { home: done.filter((g) => g[0] === 0).length, away: done.filter((g) => g[0] === 1).length },
    ...(last !== null ? { goalAt: new Date(ko + last * MIN).toISOString() } : {}),
  };
}
export const replayAt = (rec: Recording, now: Date): Match[] => rec.matches.map((r) => replayMatch(r, now));
