import type { Venue } from './types';

export interface VenueRecord { id: string; name: string; aliases?: string[]; city: string; country: string; lat: number; lng: number; tz: string; capacity?: number }
export interface ClubRecord { id: string; name: string; stadiumId: string | null; city?: { name: string; country: string; lat: number; lng: number; tz: string } }
export interface VenueOverride { clubId?: string; matchId?: string; from: string; to: string; stadiumId: string; neutral?: boolean; reason: string; source: string }

export const normal = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, ' ').trim();

export interface VenueQuery { matchId: string; date: string; homeClub: ClubRecord; providerVenue?: string | null }

/** Order of trust: the provider's venue, a dated override, the club's home, then only the city. */
export function resolveVenue(q: VenueQuery, stadiums: ReadonlyMap<string, VenueRecord>, overrides: readonly VenueOverride[]): Venue | null {
  const make = (s: VenueRecord, basis: Venue['basis'], neutral?: boolean): Venue => ({
    stadiumId: s.id, name: s.name, city: s.city, country: s.country, lat: s.lat, lng: s.lng, tz: s.tz, capacity: s.capacity, basis, ...(neutral ? { neutral } : {}),
  });
  if (q.providerVenue) {
    const want = normal(q.providerVenue);
    const hits = [...stadiums.values()].filter((s) => [s.name, ...(s.aliases ?? [])].some((n) => normal(n) === want));
    const home = hits.find((s) => s.id === q.homeClub.stadiumId);
    if (home) return make(home, 'provider');
    if (hits.length === 1) return make(hits[0]!, 'provider');
  }
  const o = overrides.find((x) => (x.matchId ? x.matchId === q.matchId : x.clubId === q.homeClub.id) && x.from <= q.date && q.date <= x.to);
  const os = o && stadiums.get(o.stadiumId);
  if (o && os) return make(os, 'override', o.neutral);
  const home = q.homeClub.stadiumId && stadiums.get(q.homeClub.stadiumId);
  if (home) return make(home, 'home');
  const c = q.homeClub.city;
  if (c) return { stadiumId: null, name: 'Venue not confirmed', city: c.name, country: c.country, lat: c.lat, lng: c.lng, tz: c.tz, basis: 'city' };
  return null;
}
