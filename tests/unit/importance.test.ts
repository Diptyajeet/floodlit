import { describe, expect, it } from 'vitest';
import { importance, reachOf, regionalLeaders, regionOf } from '@/lib/football/importance';
import { match, bernabeu } from './helpers';
describe('importance', () => {
  it('stays within each part and 0 to 100', () => {
    const top = importance(match({ stage: 'final', rivalry: 'x', competition: { id: 'cl', name: 'CL', country: 'Europe', level: 1, gender: 'men', teams: 36 }, home: { id: 'a', name: 'A', position: 1 }, away: { id: 'b', name: 'B', position: 2 }, venue: { ...bernabeu, capacity: 120000 } }));
    expect(top).toMatchObject({ competition: 40, stage: 20, rivalry: 15, position: 15, stadium: 10, total: 100 });
  });
  it('shows the Clásico from space even when no table is available', () => {
    const t = importance(match({ rivalry: 'El Clásico' })).total;
    expect(reachOf(t)).toBe('space');
  });
  it('puts an ordinary lower league match at country zoom', () => expect(reachOf(importance(match({ competition: { id: 'x', name: 'x', country: 'x', level: 5, gender: 'men' }, venue: { ...bernabeu, capacity: 5000 } })).total)).toBe('country'));
});
describe('fairness', () => {
  it('always lifts the biggest match of each region', () => {
    const kol = { ...bernabeu, lat: 22.57, lng: 88.41, capacity: 68000 };
    const isl = { id: 'isl', name: 'ISL', country: 'India', level: 3, gender: 'men' as const };
    const lead = regionalLeaders([match({ id: 'es' }), match({ id: 'isl-big', venue: kol, competition: isl, rivalry: 'Kolkata derby' }), match({ id: 'isl-small', venue: kol, competition: isl })]);
    expect([...lead].sort()).toEqual(['es', 'isl-big']);
  });
  it.each([['europe', 51.5, 0], ['south-asia', 22.5, 88.4], ['east-asia', 35.9, 139.7], ['middle-east', 24.7, 46.8], ['africa', -26.2, 28], ['africa', 30, 31.3], ['africa', 33.5, -7.6], ['south-america', -22.9, -43], ['north-america', 19.3, -99], ['oceania', -33.8, 151], ['oceania', -36.9, 174.7], ['europe', 41, 29], ['europe', 37.9, 23.7], ['europe', 36.7, -4.4], ['south-asia', 9.99, 76.3], ['east-asia', -6.2, 106.8]] as const)('%s at %d, %d', (r, lat, lng) => expect(regionOf(lat, lng)).toBe(r));
});
