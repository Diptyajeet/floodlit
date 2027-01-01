import type { Match, Region } from './types';

export interface ImportanceParts { competition: number; stage: number; position: number; rivalry: number; stadium: number; total: number }

/** Competition levels: 1 is a world or continental title, 5 is a lower national division. */
const LEVEL_POINTS: Record<number, number> = { 1: 40, 2: 36, 3: 28, 4: 18, 5: 10 };
const STAGE_POINTS = { final: 20, 'semi-final': 16, knockout: 12, group: 5, league: 0 } as const;

export function importance(m: Match): ImportanceParts {
  const competition = LEVEL_POINTS[m.competition.level] ?? 10;
  const stage = STAGE_POINTS[m.stage];
  let position = 0;
  const n = m.competition.teams;
  if (m.home.position && m.away.position && n && n > 1) {
    const side = (p: number) => 7.5 * (1 - (Math.min(p, n) - 1) / (n - 1));
    position = Math.round(side(m.home.position) + side(m.away.position));
  }
  const rivalry = m.rivalry ? 15 : 0;
  const stadium = Math.round(Math.min(10, (m.venue.capacity ?? 0) / 8000));
  const sum = competition + stage + position + rivalry + stadium;
  // Without a league table those 15 points are unknowable, so the rest is scaled up rather than counted as zero.
  const total = m.home.position && m.away.position ? sum : Math.round((sum * 100) / 85);
  return { competition, stage, position, rivalry, stadium, total: Math.min(100, total) };
}

export type Reach = 'space' | 'continent' | 'country';
export const reachOf = (total: number): Reach => (total >= 70 ? 'space' : total >= 40 ? 'continent' : 'country');

export function regionOf(lat: number, lng: number): Region {
  if (lng < -25) return lat > 13 ? 'north-america' : 'south-america';
  if (lng > 110 && lat < -8) return 'oceania';
  if (lng > 160) return 'oceania';
  if (lat < 36 && lng < 34.5) return lat > 35 && lng > 10 && lng > 22 ? 'europe' : 'africa';
  if (lat < 13 && lng < 52) return 'africa';
  if (lng >= 34.5 && lng < 61 && lat < 41.5) return 'middle-east';
  if (lng >= 61 && lng < 93 && lat < 38) return 'south-asia';
  if (lng >= 61) return 'east-asia';
  return 'europe';
}

/** Highest-ranked match of each region: these are shown from space whatever their score. */
export function regionalLeaders(matches: readonly Match[]): Set<string> {
  const best = new Map<Region, { id: string; total: number }>();
  for (const m of matches) {
    const r = regionOf(m.venue.lat, m.venue.lng);
    const total = importance(m).total;
    const cur = best.get(r);
    if (!cur || total > cur.total || (total === cur.total && m.id < cur.id)) best.set(r, { id: m.id, total });
  }
  return new Set([...best.values()].map((b) => b.id));
}
