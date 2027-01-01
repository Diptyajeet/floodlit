import { describe, expect, it } from 'vitest';
import { skyLine, subsolarPoint, sunAltitude, sunset } from '@/lib/astro/sun';
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.5);
describe('subsolarPoint', () => {
  it.each([['2027-01-01T12:33:00Z', -23.0, -7.4], ['2027-03-20T20:25:00Z', 0.0, -124.4], ['2027-06-21T14:11:00Z', 23.4, -32.3]])('%s', (t, lat, lng) => {
    const s = subsolarPoint(new Date(t)); near(s.lat, lat); near(s.lng, lng);
  });
});
describe('height of the sun on 1 January 2027 at 12:33 UTC', () => {
  const t = new Date('2027-01-01T12:33:00Z');
  it.each([['Kolkata', 22.5689, 88.4092, -13.6], ['Saitama', 35.9031, 139.7175, -58.8], ['Azteca', 19.3031, -99.1506, -9.0], ['Camp Nou', 41.3809, 2.1228, 25.0], ['Maracanã', -22.9122, -43.2303, 57.1]])('%s', (_n, lat, lng, alt) => near(sunAltitude(t, lat, lng), alt));
});
describe('sunset', () => {
  it('is close to published times and absent in polar night', () => {
    const s = sunset(new Date('2027-01-01T12:33:00Z'), 22.57, 88.36, 'Asia/Kolkata')!;
    expect(Math.abs(s.getTime() - Date.parse('2027-01-01T11:33:00Z'))).toBeLessThan(6 * 60_000);
    expect(sunset(new Date('2027-01-01T12:00:00Z'), 69.65, 18.96, 'Europe/Oslo')).toBeNull();
  });
  it('writes the sky line', () => expect(skyLine(new Date('2027-01-01T12:33:00Z'), { lat: 22.57, lng: 88.36, tz: 'Asia/Kolkata', city: 'Kolkata' })).toMatch(/^Evening in Kolkata, 6:03 PM\. Sunset was at 5:0\d PM\.$/));
});
