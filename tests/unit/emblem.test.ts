import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import flags from '@/data/flags.json';
import national from '@/data/national-grounds.json';
import more from '@/data/story-clubs.json';
import { clubs, stadiumById, stadiums } from '@/lib/data';
import { contrast, flagOf, initials, paintOf } from '@/lib/emblem';
import { markOf } from '@/lib/emblems';
describe('badges', () => {
  it.each([['Arsenal', 'ARS'], ['Manchester United', 'MU'], ['AC Milan', 'ACM'], ['PSV Eindhoven', 'PSV'], ['FC Goa', 'GOA'], ['Paris Saint-Germain', 'PSG'], ['São Paulo', 'SP'], ['Atlético Madrid', 'AM']])('%s is %s', (name, want) => expect(initials(name)).toBe(want));
  it('have one to three readable letters for every club', () => { for (const c of clubs) { expect(initials(c.name), c.name).toMatch(/^[A-Z0-9]{1,3}$/); const p = paintOf(c.colours); expect(contrast(p.field, p.ink), c.name).toBeGreaterThan(4); } });
  it('stay neutral when no colours are known', () => expect(paintOf(undefined).known).toBe(false));
});
describe('flags', () => {
  it('exist as a file with a size, for every country we name', () => { for (const k of new Set(Object.values(flags))) expect(fs.readFileSync(`public/flags/${k}.svg`, 'utf8')).toMatch(/^<svg width="640" height="480" /); });
  it('are missing only where we have none', () => expect([...new Set(stadiums.map((s) => s.country))].filter((c) => !flagOf(c)).sort()).toEqual(['Chinese Taipei', 'Kingdom of Italy', 'Kingdom of Romania', 'Kurdistan', 'Not known']));
});
describe('who plays at a ground', () => {
  it('points at real grounds', () => { for (const id of [...Object.keys(national), ...Object.keys(more)]) expect(stadiumById.has(id), id).toBe(true); });
  it('knows shared grounds, national homes and everyone else', () => {
    expect(markOf(stadiumById.get('san-siro')!).clubs.map((c) => c.name)).toEqual(['AC Milan', 'Inter Milan']);
    expect(markOf(stadiumById.get('wembley-stadium')!)).toMatchObject({ clubs: [], flag: '/flags/gb-eng.svg', team: 'home' });
    expect(markOf(stadiumById.get('la-bombonera')!)).toMatchObject({ clubs: [{ name: 'Boca Juniors' }], team: null });
    expect(markOf(stadiumById.get('hampden-park')!).team).toBe('used');
  });
});
