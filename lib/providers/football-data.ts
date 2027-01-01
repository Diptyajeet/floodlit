import { z } from 'zod';
import type { Match, MatchStatus, Stage, Venue } from '../football/types';
import { dayKey } from '../football/time';
import type { ClubRecord } from '../football/venue';
import type { Budget } from './budget';
import { ProviderError } from './types';

const num = z.number().nullish();
const side = z.object({ home: num, away: num }).nullish();
const team = z.object({ id: z.number().nullish(), name: z.string().nullish(), shortName: z.string().nullish() });
const apiMatch = z.object({
  id: z.number(), utcDate: z.string(), status: z.string(), minute: z.union([z.number(), z.string()]).nullish(),
  stage: z.string().nullish(), matchday: num, group: z.string().nullish(), venue: z.string().nullish(), lastUpdated: z.string().nullish(),
  competition: z.object({ code: z.string().nullish(), name: z.string() }),
  homeTeam: team, awayTeam: team,
  score: z.object({ duration: z.string().nullish(), fullTime: side, regularTime: side, extraTime: side, penalties: side }).nullish(),
});
export const matchesAnswer = z.object({ matches: z.array(apiMatch) });
const standingsAnswer = z.object({ standings: z.array(z.object({ type: z.string(), table: z.array(z.object({ position: z.number(), team })) })) });
type ApiMatch = z.infer<typeof apiMatch>;

const STATUS: Record<string, MatchStatus> = {
  SCHEDULED: 'date-only', TIMED: 'scheduled', IN_PLAY: 'live', PAUSED: 'half-time', EXTRA_TIME: 'extra-time', PENALTY_SHOOTOUT: 'penalties',
  FINISHED: 'finished', AWARDED: 'finished', POSTPONED: 'postponed', SUSPENDED: 'suspended', CANCELLED: 'cancelled', CANCELED: 'cancelled',
};
const STAGE: Record<string, Stage> = { FINAL: 'final', SEMI_FINALS: 'semi-final', GROUP_STAGE: 'group', LEAGUE_STAGE: 'group', REGULAR_SEASON: 'league' };

export const COMPETITIONS: Record<string, { id: string; name: string; country: string; level: number; teams?: number }> = {
  CL: { id: 'cl', name: 'Champions League', country: 'Europe', level: 1, teams: 36 },
  WC: { id: 'wc', name: 'World Cup', country: 'World', level: 1 },
  EC: { id: 'ec', name: 'European Championship', country: 'Europe', level: 1 },
  PL: { id: 'en1', name: 'Premier League', country: 'England', level: 2, teams: 20 },
  ELC: { id: 'en2', name: 'Championship', country: 'England', level: 4, teams: 24 },
  PD: { id: 'es1', name: 'La Liga', country: 'Spain', level: 2, teams: 20 },
  BL1: { id: 'de1', name: 'Bundesliga', country: 'Germany', level: 2, teams: 18 },
  SA: { id: 'it1', name: 'Serie A', country: 'Italy', level: 2, teams: 20 },
  FL1: { id: 'fr1', name: 'Ligue 1', country: 'France', level: 2, teams: 18 },
  DED: { id: 'nl1', name: 'Eredivisie', country: 'Netherlands', level: 3, teams: 18 },
  PPL: { id: 'pt1', name: 'Primeira Liga', country: 'Portugal', level: 3, teams: 18 },
  BSA: { id: 'br1', name: 'Brasileirão Série A', country: 'Brazil', level: 2, teams: 20 },
};

export interface Placing {
  club(name: string, competitionId: string): ClubRecord | null;
  venue(q: { matchId: string; date: string; homeClub: ClubRecord; providerVenue?: string | null }): Venue | null;
  rivalry(homeId: string, awayId: string): string | undefined;
}

const pair = (s: { home?: number | null; away?: number | null } | null | undefined) =>
  s && typeof s.home === 'number' && typeof s.away === 'number' ? { home: s.home, away: s.away } : undefined;

/** football-data.org adds shoot-out kicks to fullTime, so a shoot-out score is rebuilt from its parts. */
export function readScore(s: ApiMatch['score']): Pick<Match, 'score' | 'penalties' | 'afterExtraTime'> {
  if (!s) return {};
  const pens = pair(s.penalties), reg = pair(s.regularTime), ext = pair(s.extraTime), full = pair(s.fullTime);
  const extra = s.duration === 'EXTRA_TIME' || s.duration === 'PENALTY_SHOOTOUT';
  if (s.duration === 'PENALTY_SHOOTOUT' && !reg) return { penalties: pens, afterExtraTime: true };
  const score = s.duration === 'PENALTY_SHOOTOUT' && reg ? { home: reg.home + (ext?.home ?? 0), away: reg.away + (ext?.away ?? 0) } : full;
  return { ...(score ? { score } : {}), ...(pens ? { penalties: pens } : {}), ...(extra ? { afterExtraTime: true } : {}) };
}

export function mapMatch(a: ApiMatch, place: Placing, seenAt: string, positions?: ReadonlyMap<string, number>): Match | null {
  const comp = COMPETITIONS[a.competition.code ?? ''];
  if (!comp || !a.homeTeam.name || !a.awayTeam.name) return null;
  const home = place.club(a.homeTeam.name, comp.id), away = place.club(a.awayTeam.name, comp.id);
  if (!home) return null;
  const status = STATUS[a.status] ?? 'unknown';
  const id = `fd-${a.id}`;
  const guess = place.venue({ matchId: id, date: a.utcDate.slice(0, 10), homeClub: home, providerVenue: a.venue });
  if (!guess) return null;
  const date = dayKey(a.utcDate, guess.tz);
  const venue = place.venue({ matchId: id, date, homeClub: home, providerVenue: a.venue }) ?? guess;
  const minute = a.minute == null ? undefined : Number.parseInt(String(a.minute), 10) || undefined;
  const pos = (t: ApiMatch['homeTeam']) => { const p = positions?.get(`${a.competition.code}|${t.id}`); return p ? { position: p } : {}; };
  const rivalry = away && place.rivalry(home.id, away.id);
  const stage = STAGE[a.stage ?? ''] ?? 'knockout';
  return {
    id, competition: { ...comp, gender: 'men' }, stage,
    ...(a.matchday && stage !== 'knockout' ? { round: `Matchday ${a.matchday}` } : a.stage ? { round: a.stage.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) } : {}),
    home: { id: home.id, name: home.name, ...pos(a.homeTeam) },
    away: { id: away?.id ?? `fd-team-${a.awayTeam.id}`, name: away?.name ?? a.awayTeam.name, ...pos(a.awayTeam) },
    kickoff: status === 'date-only' ? null : new Date(a.utcDate).toISOString(), date, status,
    ...(minute ? { minute } : {}), ...readScore(a.score), venue, source: 'football-data', hasLiveData: true, updatedAt: seenAt,
    ...(rivalry ? { rivalry } : {}),
  };
}

export interface ClientOptions { key: string; budget: Budget; fetcher?: typeof fetch; base?: string }

export function footballDataClient({ key, budget, fetcher = fetch, base = 'https://api.football-data.org/v4' }: ClientOptions) {
  async function call<T>(path: string, shape: z.ZodType<T>): Promise<T> {
    if (!budget.take()) throw new ProviderError('rate-limited', 'own budget');
    let res: Response;
    try { res = await fetcher(`${base}${path}`, { headers: { 'X-Auth-Token': key }, signal: AbortSignal.timeout(10_000), cache: 'no-store' }); }
    catch { throw new ProviderError('down', 'No answer'); }
    if (res.status === 429) throw new ProviderError('rate-limited', 'Provider limit reached');
    if (res.status === 400 || res.status === 401 || res.status === 403) throw new ProviderError('bad-key', `Refused with ${res.status}`);
    if (!res.ok) throw new ProviderError('down', `Status ${res.status}`);
    const parsed = shape.safeParse(await res.json().catch(() => null));
    if (!parsed.success) throw new ProviderError('down', 'Unexpected answer');
    return parsed.data;
  }
  return {
    /** dateTo is exclusive upstream, so one day is added. At most ten days per call. */
    matches: (from: string, toExclusive: string) => call(`/matches?dateFrom=${from}&dateTo=${toExclusive}`, matchesAnswer),
    async standings(code: string): Promise<Map<string, number>> {
      const a = await call(`/competitions/${code}/standings`, standingsAnswer);
      const total = a.standings.filter((s) => s.type === 'TOTAL');
      return new Map(total.length === 1 ? total[0]!.table.map((r) => [`${code}|${r.team.id}`, r.position] as const) : []);
    },
  };
}
