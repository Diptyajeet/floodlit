import type { Match, Venue } from '@/lib/football/types';
export const bernabeu: Venue = { stadiumId: 'bernabeu', name: 'Santiago Bernabéu', city: 'Madrid', country: 'Spain', lat: 40.453, lng: -3.688, tz: 'Europe/Madrid', capacity: 83186, basis: 'home' };
export function match(p: Partial<Match> = {}): Match {
  return {
    id: 'm1', competition: { id: 'es1', name: 'La Liga', country: 'Spain', level: 2, gender: 'men', teams: 20 }, stage: 'league',
    home: { id: 'real-madrid', name: 'Real Madrid' }, away: { id: 'getafe', name: 'Getafe' },
    kickoff: '2027-01-16T20:00:00.000Z', date: '2027-01-16', status: 'scheduled', venue: bernabeu, source: 'football-data', hasLiveData: true,
    updatedAt: '2027-01-16T12:00:00.000Z', ...p,
  };
}
export const at = (s: string) => new Date(s);
