import { addDays } from './football/time';
import type { Match } from './football/types';
const safe = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Calendar lines may hold at most 75 bytes. Longer ones continue on the next line after a space. */
export function fold(line: string): string {
  const out: string[] = []; let cur = '', n = 0;
  for (const ch of line) { const b = Buffer.byteLength(ch); if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; }
  return [...out, cur].join('\r\n ');
}
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
/** An .ics file (RFC 5545). A match without a confirmed time becomes an all-day entry that says so. */
export function calendar(name: string, ms: readonly Match[], site: string): string {
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Floodlit//Fixtures//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${safe(`${name} matches`)}`];
  for (const m of ms) {
    const off = m.status === 'postponed';
    l.push('BEGIN:VEVENT', `UID:${m.id}@floodlit`, `DTSTAMP:${stamp(m.updatedAt)}`, ...(m.kickoff ? [`DTSTART:${stamp(m.kickoff)}`, 'DURATION:PT2H'] : [`DTSTART;VALUE=DATE:${m.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(m.date, 1).replace(/-/g, '')}`]),
      `SUMMARY:${safe(`${m.home.name} v ${m.away.name}${off ? ' (postponed)' : m.kickoff ? '' : ' (time to be confirmed)'}`)}`, `LOCATION:${safe([m.venue.name, m.venue.city, m.venue.country].join(', '))}`,
      `DESCRIPTION:${safe(`${m.competition.name}${m.round ? `, ${m.round}` : ''}. Fixture list checked on ${m.updatedAt.slice(0, 10)}. Dates and times can change.${m.venue.stadiumId ? ` ${site}/stadium/${m.venue.stadiumId}` : ''}`)}`, ...(off ? ['STATUS:CANCELLED'] : []), 'END:VEVENT');
  }
  return [...l, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
