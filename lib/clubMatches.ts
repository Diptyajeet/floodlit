import { addDays } from './football/time';
import type { Match } from './football/types';
import { fileMatches, seasonEnd } from './providers/file';
import { service } from './providers/service';
/** Everything still to come for one club, from today to the end of the season. */
export async function clubMatches(id: string): Promise<Match[]> {
  const today = new Date().toISOString().slice(0, 10), to = addDays(today, 32), feed = await service().fixtures(addDays(today, -1), to);
  return [...feed.matches, ...fileMatches(addDays(to, 1), seasonEnd)].filter((m) => (m.home.id === id || m.away.id === id) && m.status !== 'finished' && m.status !== 'cancelled').sort((a, b) => (a.kickoff ?? `${a.date}T99`).localeCompare(b.kickoff ?? `${b.date}T99`));
}
