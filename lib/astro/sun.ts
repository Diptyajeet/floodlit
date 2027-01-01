import { clock, dayKey, zonedToUtc } from '../football/time';
const RAD = Math.PI / 180;
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** Where the sun is directly overhead. Standard low-precision solar position, good to about 0.01 degrees. */
export function subsolarPoint(date: Date): { lat: number; lng: number } {
  const n = date.getTime() / 86_400_000 + 2440587.5 - 2451545.0;
  const g = (357.529 + 0.98560028 * n) * RAD;
  const q = 280.459 + 0.98564736 * n;
  const lon = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 0.00000036 * n) * RAD;
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon)) / RAD;
  const dec = Math.asin(Math.sin(tilt) * Math.sin(lon)) / RAD;
  const gmst = 280.46062 + 360.98564737 * n;
  return { lat: dec, lng: wrap(ra - gmst) };
}

/** Height of the sun above the horizon in degrees. Negative at night. */
export function sunAltitude(date: Date, lat: number, lng: number): number {
  const s = subsolarPoint(date);
  return Math.asin(Math.sin(lat * RAD) * Math.sin(s.lat * RAD) + Math.cos(lat * RAD) * Math.cos(s.lat * RAD) * Math.cos((lng - s.lng) * RAD)) / RAD;
}

/** Sunset on the local calendar day, or null where the sun does not set that day. */
export function sunset(date: Date, lat: number, lng: number, tz: string): Date | null {
  const start = zonedToUtc(dayKey(date, tz), '00:00', tz).getTime();
  const alt = (t: number) => sunAltitude(new Date(t), lat, lng) + 0.833;
  const step = 10 * 60_000;
  for (let t = start; t < start + 86_400_000; t += step) {
    if (alt(t) > 0 && alt(t + step) <= 0) {
      let a = t, b = t + step;
      while (b - a > 5000) { const m = (a + b) / 2; if (alt(m) > 0) a = m; else b = m; }
      return new Date(b);
    }
  }
  return null;
}

export function partOfDay(date: Date, lat: number, lng: number, tz: string): string {
  const alt = sunAltitude(date, lat, lng);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(date));
  if (alt > 0) return hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
  if (alt > -12) return hour < 12 ? 'Dawn' : 'Evening';
  return hour >= 17 && hour < 21 ? 'Evening' : 'Night';
}

/** For example "Evening in Kolkata, 6:03 PM. Sunset was at 5:02 PM." */
export function skyLine(date: Date, p: { lat: number; lng: number; tz: string; city: string }): string {
  const set = sunset(date, p.lat, p.lng, p.tz);
  const tail = set ? ` Sunset ${set.getTime() > date.getTime() ? 'is' : 'was'} at ${clock(set, p.tz)}.` : '';
  return `${partOfDay(date, p.lat, p.lng, p.tz)} in ${p.city}, ${clock(date, p.tz)}.${tail}`;
}
