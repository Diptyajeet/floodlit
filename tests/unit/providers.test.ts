import { describe, expect, it, vi } from 'vitest';
import { createService } from '@/lib/providers/service';
import { readScore } from '@/lib/providers/football-data';
import { matchView } from '@/lib/football/stadiumState';

const api = (over: object = {}) => ({
  id: 1, utcDate: '2027-01-16T20:00:00Z', status: 'TIMED', stage: 'REGULAR_SEASON', matchday: 20, competition: { code: 'PD', name: 'Primera Division' },
  homeTeam: { id: 86, name: 'Real Madrid CF' }, awayTeam: { id: 81, name: 'FC Barcelona' }, score: { duration: 'REGULAR', fullTime: { home: null, away: null } }, ...over,
});
const reply = (matches: object[]) => () => Response.json({ matches });
function setup(answer: () => Response | Promise<Response>, start = '2027-01-16T19:58:00Z') {
  const clock = { t: Date.parse(start) };
  const fetcher = vi.fn(async (url: string) => (url.includes('/standings') ? Response.json({ standings: [{ type: 'TOTAL', table: [{ position: 1, team: { id: 81 } }, { position: 2, team: { id: 86 } }] }] }) : answer()));
  const s = createService({ key: 'test-key', now: () => clock.t, fetcher: fetcher as unknown as typeof fetch });
  return { s, fetcher, clock, matchCalls: () => fetcher.mock.calls.filter((c) => c[0].includes('/matches')).length };
}

describe('football-data adapter', () => {
  it('maps a match to our own type, at the right ground, with its rivalry', async () => {
    const { s } = setup(reply([api({ status: 'IN_PLAY', minute: '31', score: { duration: 'REGULAR', fullTime: { home: 1, away: 0 } } })]));
    const [m] = (await s.live()).matches;
    expect(m).toMatchObject({ status: 'live', minute: 31, score: { home: 1, away: 0 }, rivalry: 'El Clásico', venue: { stadiumId: 'santiago-bernabeu' }, home: { name: 'Real Madrid' } });
  });
  it('keeps shoot-out kicks out of the score', () => {
    expect(readScore({ duration: 'PENALTY_SHOOTOUT', fullTime: { home: 6, away: 5 }, regularTime: { home: 1, away: 1 }, extraTime: { home: 1, away: 1 }, penalties: { home: 4, away: 3 } })).toEqual({ score: { home: 2, away: 2 }, penalties: { home: 4, away: 3 }, afterExtraTime: true });
    expect(readScore({ duration: 'EXTRA_TIME', fullTime: { home: 2, away: 1 } })).toEqual({ score: { home: 2, away: 1 }, afterExtraTime: true });
    expect(readScore({ duration: 'REGULAR', fullTime: { home: null, away: null } })).toEqual({});
  });
  it('notices a goal only when the score has risen between two answers', async () => {
    let n = 0; const { s, clock } = setup(() => reply([api({ status: 'IN_PLAY', score: { duration: 'REGULAR', fullTime: { home: n++ ? 1 : 0, away: 0 } } })])(), '2027-01-16T20:20:00Z');
    expect((await s.live()).matches[0]!.goalAt).toBeUndefined();
    clock.t += 61_000; const m = (await s.live()).matches[0]!;
    expect(matchView(m, new Date(clock.t), 'UTC').goalFlash).toBe(true);
  });
  it('places a Champions League guest through the wider club index', async () => {
    const { s } = setup(reply([api({ competition: { code: 'CL', name: 'UEFA Champions League' }, stage: 'LAST_16', homeTeam: { id: 1, name: 'FK Crvena Zvezda' } })]));
    expect((await s.live()).matches[0]).toMatchObject({ stage: 'knockout', round: 'Last 16', venue: { stadiumId: 'red-star-stadium' } });
  });
  it('adds table positions on the next answer', async () => {
    const { s, clock } = setup(reply([api()])); await s.live(); clock.t += 16 * 60_000;
    expect((await s.live()).matches[0]!.home.position).toBe(2);
  });
});

describe('when things go wrong', () => {
  it('works with no key at all', async () => {
    const s = createService({ now: () => Date.parse('2027-01-03T09:00:00Z') });
    expect((await s.live()).meta).toMatchObject({ provider: 'none', state: 'no-key' });
    const f = await s.fixtures('2027-01-03', '2027-01-03');
    expect(f.matches.some((m) => m.competition.id === 'isl')).toBe(true); expect(f.matches.some((m) => m.rivalry === 'Old Firm')).toBe(true);
  });
  it.each([[403, 'bad-key'], [429, 'rate-limited'], [500, 'down']])('a %d answer is reported as %s and fixtures still come from the files', async (code, state) => {
    const { s } = setup(() => new Response('{}', { status: code }));
    const f = await s.fixtures('2027-01-16', '2027-01-17');
    expect(f.meta.state).toBe(state); expect(f.matches.length).toBeGreaterThan(20); expect(f.matches.every((m) => m.source !== 'football-data')).toBe(true);
  });
  it('treats no answer and a strange answer as down', async () => {
    expect((await setup(() => Promise.reject(new Error('x'))).s.live()).meta.state).toBe('down');
    expect((await setup(() => Response.json({ hello: 1 })).s.live()).meta.state).toBe('down');
  });
  it('keeps the last answer, which then ages into a fixture after ten minutes', async () => {
    let ok = true; const { s, clock } = setup(() => (ok ? reply([api({ status: 'IN_PLAY', score: { duration: 'REGULAR', fullTime: { home: 1, away: 0 } } })])() : new Response('', { status: 503 })), '2027-01-16T20:20:00Z');
    await s.live(); ok = false; clock.t += 5 * 60_000;
    let r = await s.live(); expect(r.meta.state).toBe('down'); expect(matchView(r.matches[0]!, new Date(clock.t), 'UTC').state).toBe('live');
    clock.t += 6 * 60_000; r = await s.live(); const v = matchView(r.matches[0]!, new Date(clock.t), 'UTC');
    expect(v.state).toBe('in-progress'); expect(v.score).toBeUndefined();
  });
});

describe('the provider limit', () => {
  it('asks once for many visitors at the same moment', async () => {
    const { s, matchCalls } = setup(reply([api()])); await Promise.all(Array.from({ length: 200 }, () => s.live())); expect(matchCalls()).toBe(1);
  });
  it('stays under half of the limit during an hour of busy matches', async () => {
    const { s, fetcher, clock } = setup(() => reply(['PL', 'PD', 'BL1', 'SA', 'FL1', 'DED', 'PPL', 'ELC'].map((code, i) => api({ id: i, competition: { code, name: code }, status: 'IN_PLAY' })))(), '2027-01-16T20:00:00Z');
    const perMinute: number[] = [];
    for (let min = 0; min < 60; min++) { const before = fetcher.mock.calls.length; for (let k = 0; k < 6; k++) { await s.live(); await s.fixtures('2027-01-09', '2027-02-15'); clock.t += 10_000; } perMinute.push(fetcher.mock.calls.length - before); }
    expect(Math.max(...perMinute)).toBeLessThanOrEqual(5); expect(fetcher.mock.calls.length).toBeLessThan(300);
  });
  it('slows down when nothing is being played', async () => {
    const { s, matchCalls, clock } = setup(reply([api()]), '2027-01-16T08:00:00Z'); for (let i = 0; i < 60; i++) { await s.live(); clock.t += 60_000; } expect(matchCalls()).toBeLessThanOrEqual(4);
  });
});
