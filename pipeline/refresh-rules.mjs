// Decides whether a newly fetched league file may replace the one the site has. Pure: no network, no files, no clock.
import { leagueRows } from './rows.mjs';
const pair = (r) => `${r[4]}|${r[5]}`;
/** Two clubs can meet at the same ground twice in a season, so each pair keeps a list of scores in date order. */
function scores(rows) { const m = new Map(); for (const r of [...rows].sort((a, b) => a[2].localeCompare(b[2]))) if (r[6]) (m.get(pair(r)) ?? m.set(pair(r), []).get(pair(r))).push(r[6].join('-')); return m; }
const some = (list) => `${list.slice(0, 3).join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}`;

/**
 * @param {{ league: string, old: any[][], text: string, idOf: (name: string) => string | undefined, today: string }} o
 * @returns {{ rows: any[][], problems: string[], notes: string[], results: number, corrected: number, changed: boolean }}
 * When there is any problem, `rows` is the old list, untouched.
 */
export function judge({ league, old, text, idOf, today }) {
  const { rows, unknown, undated, strangers } = leagueRows(league, text, idOf), problems = [], notes = [];
  if (unknown.length) problems.push(`lines not understood: ${some(unknown)}`);
  if (strangers.length) problems.push(`clubs we do not know: ${some(strangers)}`);
  if (rows.length < old.length * 0.95) problems.push(`only ${rows.length} dated matches, and we have ${old.length}`);
  const busy = new Set(), clash = [], odd = [], early = [];
  for (const r of rows) {
    const [, , date, time, h, a, ft, ht] = r, name = `${h} v ${a} on ${date}`;
    for (const c of [h, a]) { if (busy.has(`${date}|${c}`)) clash.push(`${c} on ${date}`); busy.add(`${date}|${c}`); }
    if (Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) odd.push(`${name}, date or time`);
    if (ft && (Math.max(...ft) > 20 || (ht && (ht[0] > ft[0] || ht[1] > ft[1])))) odd.push(`${name}, ${ft.join('-')}`);
    if (ft && date > today) early.push(name);
  }
  if (clash.length) problems.push(`a club plays twice in one day: ${some(clash)}`);
  if (odd.length) problems.push(`values that cannot be right: ${some(odd)}`);
  if (early.length) problems.push(`results for matches not played yet: ${some(early)}`);
  const was = scores(old), is = scores(rows), lost = [], corrected = []; let results = 0;
  for (const [k, list] of was) { const next = is.get(k) ?? []; if (next.length < list.length) lost.push(k.replace('|', ' v ')); else list.forEach((s, i) => { if (next[i] !== s) corrected.push(`${k.replace('|', ' v ')} ${s} is now ${next[i]}`); }); }
  for (const [k, list] of is) results += Math.max(0, list.length - (was.get(k)?.length ?? 0));
  if (lost.length) problems.push(`results we have are missing: ${some(lost)}`);
  const had = [...was.values()].flat().length;
  if (corrected.length > Math.max(3, had * 0.05)) problems.push(`too many changed scores at once (${corrected.length}): ${some(corrected)}`);
  if (problems.length) return { rows: old, problems, notes, results: 0, corrected: 0, changed: false };
  if (corrected.length) notes.push(`corrected: ${corrected.join('; ')}`);
  if (undated.length) notes.push(`${undated.length} matches have no published date yet and are left out`);
  return { rows, problems, notes, results, corrected: corrected.length, changed: JSON.stringify(rows) !== JSON.stringify(old) };
}
