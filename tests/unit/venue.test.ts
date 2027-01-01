import { describe, expect, it } from 'vitest';
import { resolveVenue, type VenueRecord } from '@/lib/football/venue';
import { distanceKm, greatCircle } from '@/lib/geo';
const s = (id: string, name: string, aliases: string[] = []): VenueRecord => ({ id, name, aliases, city: 'Goa', country: 'India', lat: 15, lng: 73, tz: 'Asia/Kolkata' });
const grounds = new Map([s('fatorda', 'Fatorda Stadium', ['Jawaharlal Nehru Stadium']), s('bambolim', 'Bambolim Stadium'), s('kochi', 'Jawaharlal Nehru International Stadium', ['Jawaharlal Nehru Stadium'])].map((x) => [x.id, x]));
const goa = { id: 'goa', name: 'FC Goa', stadiumId: 'fatorda' };
const ov = [{ clubId: 'goa', from: '2027-02-01', to: '2027-06-01', stadiumId: 'bambolim', reason: 'move', source: 'x' }];
const q = { matchId: 'm', date: '2027-01-05', homeClub: goa };
describe('resolveVenue', () => {
  it('trusts a provider venue it knows, ignoring accents and case', () => expect(resolveVenue({ ...q, providerVenue: 'BAMBOLIM stádium' }, grounds, [])).toMatchObject({ stadiumId: 'bambolim', basis: 'provider' }));
  it('does not pick at random between two grounds with one name', () => {
    expect(resolveVenue({ ...q, providerVenue: 'Jawaharlal Nehru Stadium' }, grounds, [])).toMatchObject({ stadiumId: 'fatorda' });
    expect(resolveVenue({ ...q, homeClub: { ...goa, stadiumId: 'bambolim' }, providerVenue: 'Jawaharlal Nehru Stadium' }, grounds, [])).toMatchObject({ stadiumId: 'bambolim', basis: 'home' });
  });
  it('uses a dated override only inside its dates', () => {
    expect(resolveVenue({ ...q, date: '2027-02-10' }, grounds, ov)).toMatchObject({ stadiumId: 'bambolim', basis: 'override' });
    expect(resolveVenue(q, grounds, ov)).toMatchObject({ stadiumId: 'fatorda', basis: 'home' });
  });
  it('falls back to the city and says so', () => expect(resolveVenue({ ...q, homeClub: { id: 'x', name: 'X', stadiumId: null, city: { name: 'Pune', country: 'India', lat: 18, lng: 73, tz: 'Asia/Kolkata' } } }, grounds, [])).toMatchObject({ stadiumId: null, name: 'Venue not confirmed', basis: 'city' }));
  it('gives nothing when nothing is known', () => expect(resolveVenue({ ...q, homeClub: { id: 'x', name: 'X', stadiumId: null } }, grounds, [])).toBeNull());
});
describe('away days', () => {
  const a = { lat: 51.47, lng: -0.45 }, b = { lat: 40.64, lng: -73.78 };
  it('measures London to New York', () => expect(Math.abs(distanceKm(a, b) - 5540)).toBeLessThan(20));
  it('keeps an arc continuous across the date line', () => { const p = greatCircle({ lat: -36.9, lng: 174.7 }, { lat: 34.2, lng: -118.2 }); for (let i = 1; i < p.length; i++) expect(Math.abs(p[i]!.lng - p[i - 1]!.lng)).toBeLessThan(10); });
});
