import openfootball from '@/data/fixtures/openfootball.json';
import openligadb from '@/data/fixtures/openligadb.json';
import isl from '@/data/fixtures/isl-2026-27.json';
import { clubById, placing } from '../data';
import { addDays, zonedToUtc } from '../football/time';
import { overlay } from './overlay.mjs';
import type { Match } from '../football/types';

export interface LeagueInfo { id: string; name: string; country: string; level: number; tz: string; teams: number }
export const LEAGUES: Record<string, LeagueInfo> = Object.fromEntries(([
  ['en1', 'Premier League', 'England', 2, 'Europe/London', 20], ['en2', 'Championship', 'England', 4, 'Europe/London', 24], ['es1', 'La Liga', 'Spain', 2, 'Europe/Madrid', 20],
  ['de1', 'Bundesliga', 'Germany', 2, 'Europe/Berlin', 18], ['it1', 'Serie A', 'Italy', 2, 'Europe/Rome', 20], ['fr1', 'Ligue 1', 'France', 2, 'Europe/Paris', 18],
  ['nl1', 'Eredivisie', 'Netherlands', 3, 'Europe/Amsterdam', 18], ['pt1', 'Primeira Liga', 'Portugal', 3, 'Europe/Lisbon', 18], ['sco1', 'Scottish Premiership', 'Scotland', 3, 'Europe/London', 12],
  ['tr1', 'Süper Lig', 'Türkiye', 3, 'Europe/Istanbul', 18], ['gr1', 'Super League Greece', 'Greece', 3, 'Europe/Athens', 14], ['ch1', 'Swiss Super League', 'Switzerland', 3, 'Europe/Zurich', 12],
  ['cz1', 'Czech First League', 'Czechia', 3, 'Europe/Prague', 16], ['at1', 'Austrian Bundesliga', 'Austria', 3, 'Europe/Vienna', 12], ['be1', 'Belgian Pro League', 'Belgium', 3, 'Europe/Brussels', 18],
  ['br1', 'Brasileirão Série A', 'Brazil', 2, 'America/Sao_Paulo', 20], ['isl', 'Indian Super League', 'India', 3, 'Asia/Kolkata', 13],
] as const).map(([id, name, country, level, tz, teams]) => [id, { id, name, country, level, tz, teams }]));

export const CHECKED = { openfootball: openfootball.checkedOn, openligadb: openligadb.checkedOn, isl: isl.checkedOn };

export type Goal = [side: 0 | 1, minute: number, added: number];
export type Row = [league: string, round: string, date: string, time: string, home: string, away: string, ft: [number, number] | null, ht: [number, number] | null, goals: Goal[] | null, flag: string, from?: 'L'];
const rows = overlay(openfootball.matches, openligadb.matches) as unknown as Row[];

export function fromRow(r: Row): Match {
  const [lid, round, date, time, h, a, ft, , , flag, from] = r, source = from ? 'openligadb' : 'openfootball';
  const l = LEAGUES[lid]!, home = clubById.get(h)!, away = clubById.get(a)!;
  const id = `of-${lid}-${date}-${h}`;
  const venue = placing.venue({ matchId: id, date, homeClub: home });
  if (!venue) throw new Error(`No place for ${id}`);
  const rivalry = placing.rivalry(h, a);
  return {
    id, competition: { id: l.id, name: l.name, country: l.country, level: l.level, gender: 'men', teams: l.teams }, ...(round ? { round } : {}), stage: 'league',
    home: { id: h, name: home.name }, away: { id: a, name: away.name }, kickoff: time ? zonedToUtc(date, time, l.tz).toISOString() : null, date,
    status: flag === 'P' ? 'postponed' : flag === 'C' ? 'cancelled' : ft ? 'finished' : time ? 'scheduled' : 'date-only',
    ...(ft ? { score: { home: ft[0], away: ft[1] } } : {}), venue, source, hasLiveData: false, updatedAt: `${CHECKED[source]}T00:00:00.000Z`, ...(rivalry ? { rivalry } : {}),
  };
}

const islMatches: Match[] = isl.matches.map((m) => {
  const l = LEAGUES.isl!, home = clubById.get(m.home)!, away = clubById.get(m.away)!, rivalry = placing.rivalry(m.home, m.away);
  return {
    id: m.id, competition: { id: l.id, name: l.name, country: l.country, level: l.level, gender: 'men', teams: l.teams }, round: `Phase ${m.phase}`, stage: 'league',
    home: { id: home.id, name: home.name }, away: { id: away.id, name: away.name }, kickoff: zonedToUtc(m.date, m.time, isl.tz).toISOString(), date: m.date, status: 'scheduled',
    venue: placing.venue({ matchId: m.id, date: m.date, homeClub: home })!, source: 'isl-file', hasLiveData: false, updatedAt: `${m.checkedOn}T00:00:00.000Z`, ...(rivalry ? { rivalry } : {}),
  };
});

/** Every match in the fixture files whose date at the ground is inside the range. */
export function fileMatches(from: string, to: string, without: ReadonlySet<string> = new Set()): Match[] {
  return [...rows.filter((r) => r[2] >= from && r[2] <= to && !without.has(r[0])).map(fromRow), ...islMatches.filter((m) => m.date >= from && m.date <= to && !without.has('isl'))];
}
export const rowsOn = (date: string) => rows.filter((r) => r[2] === date);
export const seasonEnd = rows.reduce((m, r) => (r[2] > m ? r[2] : m), addDays('2027-01-01', 1));
