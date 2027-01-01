const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string, key: string, opts: Intl.DateTimeFormatOptions, locale = 'en-GB') {
  const id = `${locale}|${tz}|${key}`;
  let f = fmtCache.get(id);
  if (!f) fmtCache.set(id, (f = new Intl.DateTimeFormat(locale, { timeZone: tz, ...opts })));
  return f;
}

/** Calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dayKey(at: Date | string | number, tz: string): string {
  const p = fmt(tz, 'day', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(at));
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}

function offsetMs(at: number, tz: string): number {
  const p = fmt(tz, 'full', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(at));
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - Math.floor(at / 1000) * 1000;
}

/** Turns a wall-clock time at a place into a UTC instant, across clock changes. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const wall = Date.parse(`${date}T${time.length === 5 ? time : time.padStart(5, '0')}:00Z`);
  let t = wall - offsetMs(wall, tz);
  t = wall - offsetMs(t, tz);
  return new Date(t);
}

/** Moves a calendar date by whole days. */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function clock(at: Date | string | number, tz: string): string {
  return fmt(tz, 'clock', { hour: 'numeric', minute: '2-digit', hour12: true }, 'en-US').format(new Date(at)).replace(/\u202f/g, ' ');
}

export function longDate(date: string): string {
  return fmt('UTC', 'long', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00Z`));
}

export function shortDate(date: string): string {
  return fmt('UTC', 'short', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00Z`));
}

export function ago(from: string | number, now: number): string {
  const s = Math.max(0, Math.round((now - new Date(from).getTime()) / 1000));
  if (s < 90) return `${s} seconds ago`;
  if (s < 5400) return `${Math.round(s / 60)} minutes ago`;
  if (s < 129600) return `${Math.round(s / 3600)} hours ago`;
  return `${Math.round(s / 86400)} days ago`;
}
/** "1997", "November 2014" or "28 October 2017", for dates that may be known only in part. */
export function partDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number); if (!m) return String(y);
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', year: 'numeric', month: 'long', ...(d ? { day: 'numeric' } : {}) }).format(new Date(Date.UTC(y!, m - 1, d || 1)));
}
