import { describe, expect, it } from 'vitest';
import { judge } from '@/pipeline/refresh-rules.mjs';
const ids: Record<string, string> = { 'Arsenal FC': 'arsenal', 'Chelsea FC': 'chelsea', 'Everton FC': 'everton', 'Fulham FC': 'fulham' };
const file = (...lines: string[]) => ['= English Premier League 2026/27', '', '▪ Matchday 1', ...lines].join('\n');
const A = 'Sat Aug 22 2026', B = 'Sat Aug 29';
const before = file(A, '  15:00  Arsenal FC  v Chelsea FC  2-1 (1-0)', '  15:00  Everton FC  v Fulham FC', B, '  15:00  Chelsea FC  v Everton FC', '  15:00  Fulham FC  v Arsenal FC');
const run = (text: string, old: unknown[][] = [], today = '2026-09-01') => judge({ league: 'en1', old, text, idOf: (n: string) => ids[n], today });
const old = run(before).rows;

describe('refreshing a league', () => {
  it('reads the file it starts from', () => { expect(old).toHaveLength(4); expect(old[0]).toEqual(['en1', 'Matchday 1', '2026-08-22', '15:00', 'arsenal', 'chelsea', [2, 1], [1, 0], null, '']); });
  it('sees that nothing changed', () => expect(run(before, old)).toMatchObject({ changed: false, results: 0, problems: [] }));
  it('takes new results', () => expect(run(before.replace('v Fulham FC', 'v Fulham FC  0-0 (0-0)'), old)).toMatchObject({ changed: true, results: 1, corrected: 0, problems: [] }));
  it('takes a new kick-off time and a postponement', () => { const r = run(before.replace('15:00  Fulham FC', '17:30  Fulham FC').replace('v Everton FC', 'v Everton FC  [postponed]'), old); expect(r).toMatchObject({ changed: true, problems: [] }); expect(r.rows[3]![3]).toBe('17:30'); expect(r.rows[2]![9]).toBe('P'); });
  it('takes a corrected score and says so', () => { const r = run(before.replace('2-1', '2-2'), old); expect(r).toMatchObject({ changed: true, corrected: 1 }); expect(r.notes.join()).toContain('2-1 is now 2-2'); });
  it.each([
    ['a lost result', before.replace('  2-1 (1-0)', ''), 'missing'],
    ['a club it does not know', before.replaceAll('Fulham FC', 'Fulham Town'), 'do not know: Fulham Town'],
    ['a line it cannot read', `${before}\n  something new`, 'not understood'],
    ['a shorter list', file(A, '  15:00  Arsenal FC  v Chelsea FC  2-1 (1-0)'), 'only 1 dated matches'],
    ['an empty answer', '', 'only 0 dated matches'],
    ['a web page instead of the file', '<!DOCTYPE html><title>Oops</title>', 'not understood'],
    ['a result from the future', before.replace('v Everton FC', 'v Everton FC  1-0'), 'not played yet', '2026-08-25'],
    ['a half-time score above the final score', before.replace('(1-0)', '(3-0)'), 'cannot be right'],
    ['a club that plays twice in a day', before.replace(`${B}\n`, ''), 'twice in one day'],
  ])('refuses %s and keeps the old data', (_, text, why, today = '2026-09-01') => { const r = run(text, old, today); expect(r.changed).toBe(false); expect(r.rows).toBe(old); expect(r.problems.join()).toContain(why); });
});
