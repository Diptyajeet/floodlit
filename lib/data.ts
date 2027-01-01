// Server and build-time data. Never import this from a client component: it is large.
import clubsJson from '@/data/clubs.json';
import lookupJson from '@/data/club-lookup.json';
import overridesJson from '@/data/venue-overrides.json';
import rivalriesJson from '@/data/rivalries.json';
import stadiumsJson from '@/data/stadiums.json';
import type { VenueOverride } from './football/venue';
import { resolveVenue, type ClubRecord } from './football/venue';
import type { Placing } from './providers/football-data';

export interface Stadium {
  id: string; qid: string; name: string; aliases?: string[]; city: string | null; country: string; lat: number; lng: number; tz: string; tier: 'A' | 'B' | 'C';
  capacity?: number; capacityDate?: string; opened?: number; surface?: string; website?: string; wiki?: string; otherCountries?: string[]; clubs: string[];
}
export interface Club extends ClubRecord { qid: string; fullName: string; league: string; colours?: string[] }

export const stadiums = stadiumsJson as unknown as Stadium[];
export const clubs = clubsJson as unknown as Club[];
export const overrides = overridesJson as VenueOverride[];
export const stadiumById = new Map(stadiums.map((s) => [s.id, s]));
export const clubById = new Map(clubs.map((c) => [c.id, c]));
const venueRecords = new Map(stadiums.map((s) => [s.id, { ...s, city: s.city ?? s.country }]));

const STOP = new Set('fc cf sc ac afc club de the futbol football clube sv ss us cd ud rc sk fk sad esporte'.split(' '));
export function clubKey(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/æ/g, 'ae')
    .replace(/\b(\p{L})\.(?=\p{L}\b)/gu, '$1').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((t) => !STOP.has(t)).sort().join(' ');
}
const byKey = new Map<string, Club>();
for (const c of clubs) for (const n of [c.fullName, c.name]) if (!byKey.has(clubKey(n))) byKey.set(clubKey(n), c);
const lookup = lookupJson as unknown as Record<string, [string, string]>;

const rivalry = new Map<string, string>();
for (const [a, b, name] of rivalriesJson as [string, string, string][]) { rivalry.set(`${a}|${b}`, name); rivalry.set(`${b}|${a}`, name); }

export const placing: Placing = {
  club(name) {
    const k = clubKey(name);
    const known = byKey.get(k);
    if (known) return known;
    const hit = lookup[k];
    return hit ? { id: k.replace(/ /g, '-'), name: hit[0], stadiumId: hit[1] } : null;
  },
  venue: (q) => resolveVenue(q, venueRecords, overrides),
  rivalry: (a, b) => rivalry.get(`${a}|${b}`),
};
