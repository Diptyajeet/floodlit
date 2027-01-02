import { describe, expect, it } from 'vitest';
import { fileMatches } from '@/lib/providers/file';
import { overlay } from '@/lib/providers/overlay.mjs';
import { judgeLiga } from '@/pipeline/openligadb.mjs';
type Raw = { matchDateTimeUTC: string; matchIsFinished: boolean; group: { groupOrderID: number }; team1: { teamId: number; teamName: string }; team2: { teamId: number; teamName: string }; matchResults: { resultTypeID: number; pointsTeam1: number; pointsTeam2: number }[] };
const teams = { 1: 'arsenal', 2: 'chelsea', 3: 'everton', 4: 'fulham' } as Record<string, string>, today = '2027-01-02';
const m = (h: number, a: number, when: string, round: number, ft?: [number, number]): Raw => ({ matchDateTimeUTC: when, matchIsFinished: !!ft, group: { groupOrderID: round }, team1: { teamId: h, teamName: `Team ${h}` }, team2: { teamId: a, teamName: `Team ${a}` }, matchResults: ft ? [{ resultTypeID: 2, pointsTeam1: ft[0], pointsTeam2: ft[1] }, { resultTypeID: 1, pointsTeam1: 0, pointsTeam2: 0 }] : [] });
const row = (h: string, a: string, date: string, time = '15:00', ft: number[] | null = null, flag = '') => ['en1', 'R', date, time, h, a, ft, null, null, flag];
const base = [row('arsenal', 'chelsea', '2026-08-22', '15:00', [2, 1]), row('everton', 'fulham', '2026-11-07', '15:00', null, 'P'), row('chelsea', 'everton', '2027-01-16', ''), row('fulham', 'arsenal', '2027-01-16', ''), row('arsenal', 'everton', '2027-03-06', ''), row('chelsea', 'fulham', '2027-03-06', '')];
const good = () => [m(1, 2, '2026-08-22T14:00:00Z', 1, [2, 1]), m(3, 4, '2026-11-06T20:00:00Z', 2, [0, 3]), m(2, 3, '2027-01-15T20:00:00Z', 3), m(4, 1, '2027-01-17T16:30:00Z', 3), m(1, 3, '2027-03-06T15:00:00Z', 4), m(2, 4, '2027-03-06T15:00:00Z', 4)];
const run = (data: unknown, old: unknown[][] = []) => judgeLiga({ league: 'en1', tz: 'Europe/London', data, old, base, today, teams });
const first = run(good());

describe('reading OpenLigaDB', () => {
  it('counts only results that are new to the site', () => expect(first).toMatchObject({ results: 1, problems: [], changed: true }));
  it('writes times on the clocks of the league, summer and winter', () => { expect(first.rows.find((r) => r[1] === 'arsenal' && r[2] === 'chelsea')).toEqual(['en1', 'arsenal', 'chelsea', '2026-08-22', '15:00', [2, 1]]); expect(first.rows.find((r) => r[1] === 'everton')![4]).toBe('20:00'); });
  it('ignores a round that has only a placeholder time', () => expect(first.rows.some((r) => r[3] === '2027-03-06')).toBe(false));
  it('sees that nothing changed', () => expect(run(good(), first.rows)).toMatchObject({ changed: false, results: 0 }));
  it('keeps openfootball’s score and reports the difference', () => { const d = good(); d[0]!.matchResults[0]!.pointsTeam1 = 3; const r = run(d); expect(r.problems).toEqual([]); expect(r.notes.join()).toContain('openfootball 2-1, OpenLigaDB 3-1'); expect(overlay(base, r.rows)[0]![6]).toEqual([2, 1]); });
  it.each<[string, (d: Raw[]) => unknown, string]>([
    ['an answer that is not a list', () => ({ error: 'busy' }), 'not a list'],
    ['a team it does not know', (d) => { d[1]!.team1 = { teamId: 99, teamName: 'Test XI' }; return d; }, 'do not know: Test XI'],
    ['a finished match without a score', (d) => { d[1]!.matchResults = []; return d; }, 'no score'],
    ['a result before the match', (d) => { d[2] = m(2, 3, '2027-01-15T20:00:00Z', 3, [1, 0]); return d; }, 'before the match'],
    ['a lost result', (d) => { d[1]!.matchIsFinished = false; d[1]!.matchDateTimeUTC = '2027-02-01T20:00:00Z'; return d; }, 'are missing'],
    ['a short list', (d) => d.slice(0, 2), 'only 2 matches'],
    ['a club that plays twice in a day', (d) => { d[3]!.matchDateTimeUTC = '2027-01-15T18:00:00Z'; d[3]!.team2 = d[3]!.team2; d[2]!.matchDateTimeUTC = '2027-03-06T20:00:00Z'; return d; }, 'twice in one day'],
  ])('refuses %s and keeps what it had', (_, spoil, why) => { const r = run(spoil(good()), first.rows); expect(r.rows).toBe(first.rows); expect(r.changed).toBe(false); expect(r.problems.join()).toContain(why); });
});
describe('on the site', () => {
  it('a finished match takes score, date and time, and loses the postponed mark', () => expect(overlay(base, first.rows)[1]).toEqual(['en1', 'R', '2026-11-06', '20:00', 'everton', 'fulham', [0, 3], null, null, '', 'L']));
  it('leaves matches alone that it knows nothing new about', () => { expect(overlay(base, first.rows)[0]).toBe(base[0]); expect(overlay(base, first.rows)[4]).toBe(base[4]); });
  it('names the source of each match', () => { const all = fileMatches('2026-08-01', '2027-06-30'), liga = all.filter((x) => x.source === 'openligadb'); expect(liga.length).toBeGreaterThan(290); expect(new Set(liga.map((x) => x.competition.id))).toEqual(new Set(['en1', 'de1', 'nl1'])); expect(all.find((x) => x.home.id === 'everton' && x.away.id === 'coventry-city')).toMatchObject({ date: '2026-11-06', kickoff: '2026-11-06T20:00:00.000Z', status: 'finished', source: 'openligadb' }); });
});
