import { distanceKm } from './geo';
type P = { lat: number; lng: number };
export const TRIES = 6, FIRST_DAY = '2027-01-01';
export const dayNumber = (day: string) => Math.round((Date.parse(day) - Date.parse(FIRST_DAY)) / 86_400_000);
/** Every ground comes up once before any comes back, in a new order each round, and never twice in a row. */
export function pickOfDay(ids: readonly string[], day: string): string {
  const n = ids.length, d = dayNumber(day), round = Math.floor(d / n), at = ((d % n) + n) % n;
  const order = (r: number) => { let s = (Math.abs(r * 7919 + 104729) % 2147483646) + 1; const a = [...ids].sort(); for (let i = n - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
  const now = order(round); if (n > 1 && now[0] === order(round - 1)[n - 1]) [now[0], now[1]] = [now[1]!, now[0]!]; return now[at]!;
}
/** How far and which way to go from a guess to the answer. */
export function hint(from: P, to: P): { km: number; way: string; deg: number } {
  const r = Math.PI / 180, y = Math.sin((to.lng - from.lng) * r) * Math.cos(to.lat * r), x = Math.cos(from.lat * r) * Math.sin(to.lat * r) - Math.sin(from.lat * r) * Math.cos(to.lat * r) * Math.cos((to.lng - from.lng) * r), deg = (Math.atan2(y, x) / r + 360) % 360;
  return { km: Math.round(distanceKm(from, to)), deg, way: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(deg / 45) % 8]! };
}
