import { describe, expect, it } from 'vitest';
import { crowdLevel } from '@/components/app/crowd';
import { frame } from '@/components/places/PlaceGlobe';
import cups from '@/data/world-cups.json';
import derbies from '@/data/derbies.json';
import extremes from '@/data/extremes.json';
import pages from '@/data/atlas-sources.json';
import { calendar, fold } from '@/lib/calendar';
import { dayNumber, hint, pickOfDay } from '@/lib/daily';
import { stadiumById } from '@/lib/data';
import { fileMatches } from '@/lib/providers/file';
import { addDays } from '@/lib/football/time';
import { story, storyIds } from '@/lib/stories';

describe('stories', () => {
  it('has at least 40, each with sources for every claim', () => { const ids = storyIds(); expect(ids.length).toBeGreaterThanOrEqual(40); for (const id of ids) { expect(stadiumById.get(id)?.tier, id).toBe('A'); expect(story(id)!.nights.length, id).toBeGreaterThanOrEqual(3); } });
  it('refuses odd names instead of reading other files', () => { expect(story('../clubs')).toBeNull(); });
});
describe('atlas', () => {
  it('has every World Cup, with exactly one ground for the final', () => { expect(cups.map((c) => c.year)).toEqual([1930, 1934, 1938, ...Array.from({ length: 20 }, (_, i) => 1950 + i * 4)]); for (const c of cups) { expect(c.venues.length, String(c.year)).toBe(c.venueCount); expect(c.venues.filter((v) => 'final' in v && v.final)).toHaveLength(1); expect(c.line.length).toBeGreaterThan(10); expect(c.final === null).toBe(c.year === 1950); } });
  it('gives every entry a source, a place and a real stadium page', () => { for (const x of [...derbies, ...extremes, ...cups]) expect((pages as Record<string, unknown>)[x.source], x.source).toBeTruthy(); for (const d of derbies) expect(stadiumById.has(d.at!), d.id).toBe(true); for (const x of extremes) { expect(Number.isFinite(x.lat) && Number.isFinite(x.lng), x.name).toBe(true); if ('id' in x && x.id) expect(stadiumById.has(x.id), x.name).toBe(true); } for (const v of cups.flatMap((c) => c.venues as { name: string; id?: string }[])) if (v.id) expect(stadiumById.has(v.id), v.name).toBe(true); });
});
describe('calendar', () => {
  const ms = fileMatches('2027-01-01', '2027-01-20'), timed = ms.find((m) => m.kickoff)!, open = ms.find((m) => !m.kickoff)!;
  it('writes UTC times, and all-day entries when the time is open', () => { const t = calendar('Club', [timed, open], 'https://x.test'); expect(t).toContain(`DTSTART:${timed.kickoff!.replace(/[-:]|\.\d{3}/g, '')}`); expect(t).toContain(`DTSTART;VALUE=DATE:${open.date.replace(/-/g, '')}`); expect(t.replace(/\r\n /g, '')).toContain('time to be confirmed'); expect(t.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)).toBe(true); });
  it('escapes commas and folds long lines without breaking letters', () => { const l = `SUMMARY:${'ü'.repeat(90)}`; expect(fold(l).split('\r\n ').join('')).toBe(l); expect(calendar('A, B; C', [], '')).toContain('A\\, B\\; C'); });
});
describe('guess the ground', () => {
  const ids = storyIds();
  it('shows every ground once in a round and never the same one twice in a row', () => { const seen = Array.from({ length: ids.length * 3 }, (_, i) => pickOfDay(ids, addDays('2027-01-01', i))); expect(new Set(seen.slice(0, ids.length)).size).toBe(ids.length); expect(new Set(seen.slice(ids.length, ids.length * 2)).size).toBe(ids.length); seen.forEach((s, i) => { if (i) expect(s).not.toBe(seen[i - 1]); }); });
  it('works before its first day and does not depend on list order', () => { expect(ids).toContain(pickOfDay(ids, '2026-03-04')); expect(pickOfDay([...ids].reverse(), '2027-05-05')).toBe(pickOfDay(ids, '2027-05-05')); expect(dayNumber('2027-01-01')).toBe(0); });
  it('points the right way', () => { expect(hint({ lat: 0, lng: 0 }, { lat: 10, lng: 0 }).way).toBe('north'); expect(hint({ lat: 0, lng: 170 }, { lat: 0, lng: -170 }).way).toBe('east'); expect(hint({ lat: 53.43, lng: -2.96 }, { lat: 53.46, lng: -2.29 })).toMatchObject({ km: 44, way: 'east' }); });
});
describe('crowd sound', () => {
  it('is silent without a match and grows on the way in', () => { expect(crowdLevel([], 5)).toBe(0); const far = crowdLevel([{ km: 6000, intensity: 1 }], 2), near = crowdLevel([{ km: 300, intensity: 1 }], 2), close = crowdLevel([{ km: 10, intensity: 1 }], 6); expect(far).toBeLessThan(near); expect(near).toBeLessThan(close); expect(close).toBeLessThanOrEqual(1); const many = Array.from({ length: 60 }, () => ({ km: 500, intensity: 1 })); expect(crowdLevel(many, 1.2)).toBeLessThan(0.4); });
});
describe('framing places', () => {
  it('centres across the date line', () => { expect(Math.abs(frame([{ id: 'a', name: '', lat: 0, lng: 179 }, { id: 'b', name: '', lat: 0, lng: -179 }], 500).lng)).toBeCloseTo(180, 0); });
  it('comes closer for places that are close together', () => { const p = (lng: number) => ({ id: String(lng), name: '', lat: 46, lng }); expect(frame([p(7), p(9)], 500).zoom).toBeGreaterThan(frame([p(-40), p(40)], 500).zoom); });
});
