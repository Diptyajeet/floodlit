// Server and build-time only: it reads the large data files.
import national from '@/data/national-grounds.json';
import more from '@/data/story-clubs.json';
import { clubs, type Stadium } from './data';
import { flagOf, type GroundMark } from './emblem';
export function markOf(s: Stadium): GroundMark {
  const here = clubs.filter((c) => c.stadiumId === s.id).map((c) => ({ name: c.name, ...(c.colours?.length ? { colours: c.colours } : {}) }));
  const why = (national as Record<string, string>)[s.id];
  return { clubs: here.length ? here : (more as Record<string, { name: string; colours?: string[] }[]>)[s.id] ?? [], country: s.country, flag: flagOf(s.country), team: why === 'story' ? 'home' : why ? 'used' : null };
}
