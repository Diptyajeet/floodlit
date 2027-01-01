import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { replayAt, replayMatch, type Recording } from '@/lib/providers/replay';
import { matchView } from '@/lib/football/stadiumState';
const rec = JSON.parse(fs.readFileSync('public/data/replay.json', 'utf8')) as Recording;
const after = (iso: string, min: number) => new Date(Date.parse(iso) + min * 60_000);
describe('replay of a recorded matchday', () => {
  it('reaches every recorded final score and half-time score', () => {
    for (const r of rec.matches) {
      const ko = r.match.kickoff!;
      expect(replayMatch(r, after(ko, 125)).score).toEqual(r.match.score);
      if (r.ht) expect(replayMatch(r, after(ko, 50)).score).toEqual({ home: r.ht[0], away: r.ht[1] });
      expect(replayMatch(r, after(ko, -5)).score).toBeUndefined();
    }
  });
  it('never shows a running score when goal minutes were not recorded', () => {
    const r = rec.matches.find((x) => !x.goals && x.match.score!.home + x.match.score!.away > 0)!;
    for (const t of [1, 30, 46, 70, 109]) expect(replayMatch(r, after(r.match.kickoff!, t)).score).toBeUndefined();
  });
  it('counts recorded goals up in order and agrees with the half-time score', () => {
    for (const r of rec.matches.filter((x) => x.goals?.length)) {
      let prev = 0;
      for (let t = 0; t < 125; t++) { const s = replayMatch(r, after(r.match.kickoff!, t)); const n = s.score!.home + s.score!.away; expect(n).toBeGreaterThanOrEqual(prev); prev = n; }
      expect(replayMatch(r, after(r.match.kickoff!, 46.999)).score).toEqual({ home: r.ht![0], away: r.ht![1] });
      expect(prev).toBe(r.match.score!.home + r.match.score!.away);
    }
  });
  it('covers live, half-time and finished views across the day', () => {
    const states = new Set<string>(); for (let h = 9; h < 26; h += 0.25) for (const m of replayAt(rec, after(`${rec.date}T00:00:00Z`, h * 60))) states.add(matchView(m, after(`${rec.date}T00:00:00Z`, h * 60), 'UTC').state);
    for (const s of ['today', 'warming', 'live', 'half-time', 'finished']) expect(states).toContain(s);
  });
});
