import { describe, expect, it } from 'vitest';
import isl from '@/data/fixtures/isl-2026-27.json';
import openfootball from '@/data/fixtures/openfootball.json';
import { clubs, overrides, stadiumById, stadiums } from '@/lib/data';
import { CHECKED, fileMatches, seasonEnd } from '@/lib/providers/file';
import { distanceKm } from '@/lib/geo';
describe('stadium data', () => {
  // Coordinates from the English Wikipedia article of each ground, read separately from Wikidata.
  it.each([['camp-nou', 41.38087, 2.122802], ['salt-lake-stadium', 22.569, 88.409], ['maracana-stadium', -22.91216, -43.23018], ['wembley-stadium', 51.55583, -0.27972], ['estadio-azteca', 19.30306, -99.15056], ['saitama-stadium-2002', 35.90306, 139.7175], ['fnb-stadium', -26.23475, 27.98239]])('%s is within 300 m of trusted coordinates', (id, lat, lng) => expect(distanceKm(stadiumById.get(id)!, { lat, lng })).toBeLessThan(0.3));
  it('has unique ids and valid places', () => {
    expect(new Set(stadiums.map((s) => s.id)).size).toBe(stadiums.length);
    for (const s of stadiums) { expect(Math.abs(s.lat)).toBeLessThan(80); expect(s.name).not.toMatch(/^Q\d+$/); if (s.capacity) expect(s.capacity).toBeLessThanOrEqual(200000); }
  });
  it('gives every club a ground or an honest city', () => { for (const c of clubs) expect(c.stadiumId ? stadiumById.has(c.stadiumId) : !!c.city).toBe(true); });
  it('has overrides that point at real grounds', () => { for (const o of overrides) { expect(stadiumById.has(o.stadiumId)).toBe(true); expect(o.source).toMatch(/^https:/); } });
});
describe('fixture files', () => {
  const all = fileMatches('2026-01-01', seasonEnd);
  it('builds every match without an id clash', () => { expect(all.length).toBe(openfootball.matches.length + isl.matches.length); expect(openfootball.matches.length).toBeGreaterThan(4300); expect(new Set(all.map((m) => m.id)).size).toBe(all.length); });
  it('lights the Kolkata derby at Salt Lake, and moves Goa to Bambolim', () => {
    expect(all.find((m) => m.rivalry === 'Kolkata derby')).toMatchObject({ kickoff: '2027-02-28T14:00:00.000Z', venue: { stadiumId: 'salt-lake-stadium' } });
    expect(all.find((m) => m.rivalry === 'Goan derby')!.venue).toMatchObject({ stadiumId: 'gmc-athletic-stadium', basis: 'override' });
  });
  it('says when a ground is not confirmed', () => expect(all.find((m) => m.home.id === 'casa-pia')!.venue).toMatchObject({ stadiumId: null, basis: 'city', city: 'Lisbon' }));
  it('knows when it was checked', () => expect(CHECKED.isl).toMatch(/^\d{4}-\d\d-\d\d$/));
});
