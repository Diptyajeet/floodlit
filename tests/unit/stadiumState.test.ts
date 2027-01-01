import { describe, expect, it } from 'vitest';
import { matchesForDay, matchView, stadiumState } from '@/lib/football/stadiumState';
import { zonedToUtc } from '@/lib/football/time';
import { at, match } from './helpers';
const M = 'Europe/Madrid', K = 'Asia/Kolkata';

describe('every stadium state', () => {
  const fresh = (now: string) => ({ updatedAt: now });
  it('is dark without a match', () => expect(stadiumState([], at('2027-01-16T12:00:00Z')).state).toBe('dark'));
  it('glows softly before the last hour', () => expect(matchView(match(), at('2027-01-16T12:00:00Z'), M)).toMatchObject({ state: 'today', label: 'Kicks off 9:00 PM' }));
  it('warms up in the last hour, brighter as kick-off nears', () => {
    const a = matchView(match(), at('2027-01-16T19:05:00Z'), M), b = matchView(match(), at('2027-01-16T19:55:00Z'), M);
    expect(a.state).toBe('warming'); expect(b.intensity).toBeGreaterThan(a.intensity); expect(b.label).toBe('Kicks off in 5 min');
  });
  it('is live only when the provider says so', () => {
    const now = '2027-01-16T20:30:00Z';
    expect(matchView(match({ status: 'live', minute: 30, score: { home: 1, away: 0 }, ...fresh(now) }), at(now), M)).toMatchObject({ state: 'live', score: '1–0', label: '30′', intensity: 1 });
    expect(matchView(match({ status: 'scheduled' }), at(now), M)).toMatchObject({ state: 'in-progress', label: 'Kicked off 9:00 PM, no live score available' });
    expect(matchView(match(), at(now), M).score).toBeUndefined();
  });
  it('is at half strength at half-time', () => {
    const now = '2027-01-16T20:48:00Z';
    expect(matchView(match({ status: 'half-time', score: { home: 0, away: 0 }, ...fresh(now) }), at(now), M)).toMatchObject({ state: 'half-time', intensity: 0.5 });
  });
  it('shows a final score', () => expect(matchView(match({ status: 'finished', score: { home: 2, away: 1 } }), at('2027-01-16T22:30:00Z'), M)).toMatchObject({ state: 'finished', score: '2–1' }));
  it('never says finished from the clock alone', () => {
    expect(matchView(match(), at('2027-01-16T22:14:00Z'), M).state).toBe('in-progress');
    expect(matchView(match(), at('2027-01-16T22:16:00Z'), M)).toMatchObject({ state: 'no-result', label: 'Result not available yet' });
  });
  it('goes dark with a label when postponed after the page was opened', () => {
    const open = match(); const later = { ...open, status: 'postponed' as const };
    expect(stadiumState([open], at('2027-01-16T12:00:00Z'), M).state).toBe('today');
    expect(stadiumState([later], at('2027-01-16T20:30:00Z'), M)).toMatchObject({ state: 'postponed', intensity: 0, label: 'Postponed' });
  });
  it('marks an unknown kick-off time', () => expect(matchView(match({ kickoff: null, status: 'date-only' }), at('2027-01-16T20:30:00Z'), M)).toMatchObject({ state: 'time-tbc', label: 'Time to be confirmed' }));
  it('falls back to the fixture when live data is over ten minutes old', () => {
    const m = match({ status: 'live', score: { home: 1, away: 0 }, updatedAt: '2027-01-16T20:20:00Z' });
    expect(matchView(m, at('2027-01-16T20:29:00Z'), M).state).toBe('live');
    const v = matchView(m, at('2027-01-16T20:31:00Z'), M);
    expect(v.state).toBe('in-progress'); expect(v.score).toBeUndefined();
  });
  it('does not reveal a final score at a moment before kick-off', () => {
    const v = matchView(match({ status: 'finished', score: { home: 2, away: 1 } }), at('2027-01-16T18:00:00Z'), M);
    expect(v.state).toBe('today'); expect(v.score).toBeUndefined();
  });
  it('flashes only for a goal from the last two minutes', () => {
    const now = at('2027-01-16T20:30:00Z'), live = match({ status: 'live', score: { home: 1, away: 0 }, updatedAt: '2027-01-16T20:30:00Z' });
    expect(matchView({ ...live, goalAt: '2027-01-16T20:28:30Z' }, now, M).goalFlash).toBe(true);
    expect(matchView({ ...live, goalAt: '2027-01-16T20:27:30Z' }, now, M).goalFlash).toBe(false);
    expect(matchView(live, now, M).goalFlash).toBe(false);
  });
});

describe('extra time and penalties', () => {
  it('keeps the shoot-out apart from the score', () => {
    const now = '2027-01-16T22:45:00Z';
    expect(matchView(match({ status: 'extra-time', minute: 105, score: { home: 2, away: 2 }, updatedAt: now }), at(now), M)).toMatchObject({ state: 'live', label: 'Extra time, 105′', score: '2–2' });
    expect(matchView(match({ status: 'finished', score: { home: 2, away: 2 }, penalties: { home: 4, away: 3 }, afterExtraTime: true }), at(now), M))
      .toMatchObject({ score: '2–2 (4–3 on penalties)', label: 'Full time, decided on penalties' });
  });
});

describe('days and time zones', () => {
  it('puts a 21:00 Madrid match on the next day in India', () => {
    const m = match({ kickoff: zonedToUtc('2027-01-16', '21:00', M).toISOString() });
    const now = at('2027-01-15T12:00:00Z');
    expect(matchesForDay([m], '2027-01-16', M, now)).toHaveLength(1);
    expect(matchesForDay([m], '2027-01-16', K, now)).toHaveLength(0);
    expect(matchesForDay([m], '2027-01-17', K, now)).toHaveLength(1);
  });
  it('handles European clock changes in March and October', () => {
    expect(zonedToUtc('2027-03-27', '21:00', M).toISOString()).toBe('2027-03-27T20:00:00.000Z');
    expect(zonedToUtc('2027-03-28', '21:00', M).toISOString()).toBe('2027-03-28T19:00:00.000Z');
    expect(zonedToUtc('2027-10-30', '21:00', M).toISOString()).toBe('2027-10-30T19:00:00.000Z');
    expect(zonedToUtc('2027-10-31', '21:00', M).toISOString()).toBe('2027-10-31T20:00:00.000Z');
  });
  it('keeps a match that runs past midnight on the globe', () => {
    const m = match({ kickoff: '2027-01-16T22:30:00Z' });
    const after = at('2027-01-16T23:40:00Z'); // 00:40 on the 17th in Madrid
    expect(matchesForDay([m], '2027-01-17', M, after)).toHaveLength(1);
    expect(stadiumState([m], after, M).state).toBe('in-progress');
    expect(matchesForDay([{ ...m, status: 'finished', score: { home: 1, away: 1 } }], '2027-01-17', M, at('2027-01-17T01:00:00Z'))).toHaveLength(0);
    expect(matchesForDay([m], '2027-01-18', M, after)).toHaveLength(0);
  });
  it('a fixture lights its ground only on its own day', () => {
    const m = match({ kickoff: '2027-05-09T19:00:00Z', date: '2027-05-09' });
    expect(matchesForDay([m], '2027-01-01', M, at('2027-01-01T12:00:00Z'))).toHaveLength(0);
    expect(matchesForDay([m], '2027-05-09', M, at('2027-01-01T12:00:00Z'))).toHaveLength(1);
  });
});

describe('two matches at one ground on one day', () => {
  const a = match({ id: 'a', kickoff: '2027-01-16T12:00:00Z', status: 'finished', score: { home: 1, away: 0 } });
  const b = match({ id: 'b', kickoff: '2027-01-16T20:00:00Z' });
  it('prefers the live one, then the next one, then the last result', () => {
    expect(stadiumState([a, b], at('2027-01-16T15:00:00Z'), M)).toMatchObject({ state: 'today', match: { id: 'b' } });
    const live = { ...b, status: 'live' as const, score: { home: 0, away: 0 }, updatedAt: '2027-01-16T20:10:00Z' };
    expect(stadiumState([a, live], at('2027-01-16T20:10:00Z'), M)).toMatchObject({ state: 'live', match: { id: 'b' } });
  });
  it('picks the earlier of two upcoming matches in either order', () => {
    const c = { ...a, id: 'c', status: 'scheduled' as const };
    for (const list of [[b, c], [c, b]]) expect(stadiumState(list, at('2027-01-16T08:00:00Z'), M).match?.id).toBe('c');
  });
});
