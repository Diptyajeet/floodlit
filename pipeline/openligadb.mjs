// Reads OpenLigaDB (ODbL 1.0) for the leagues where openfootball is late. Pure, apart from the lists at the top.
import { overlay } from '../lib/providers/overlay.mjs';
/** Their league, and their team numbers with our club ids. All 56 pairs were checked by eye on 2 January 2027. */
export const LIGA = {
  en1: { code: 'pl', season: 2026, teams: { 2617: 'arsenal', 8795: 'coventry-city', 8791: 'hull-city', 2556: 'manchester-united', 541: 'everton', 2489: 'crystal-palace', 8796: 'ipswich-town', 8794: 'sunderland', 8793: 'nottingham-forest', 8792: 'leeds-united', 5967: 'brentford', 452: 'tottenham-hotspur', 8790: 'brighton-hove-albion', 438: 'aston-villa', 4244: 'manchester-city', 2942: 'bournemouth', 1075: 'newcastle-united', 370: 'liverpool', 549: 'fulham', 364: 'chelsea' } },
  de1: { code: 'bl1', season: 2026, teams: { 40: 'bayern-munich', 16: 'vfb-stuttgart', 1635: 'rb-leipzig', 87: 'borussia-monchengladbach', 81: '1-fsv-mainz-05', 31: 'paderborn-07', 80: '1-fc-union-berlin', 91: 'eintracht-frankfurt', 65: '1-fc-koln', 175: 'tsg-1899-hoffenheim', 198: 'elversberg', 6: 'bayer-04-leverkusen', 7: 'borussia-dortmund', 100: 'hamburger-sv', 112: 'freiburg', 134: 'werder-bremen', 95: 'augsburg', 9: 'schalke-04' } },
  nl1: { code: 'ere', season: 2026, teams: { 1279: 'cambuur', 1769: 'excelsior-rotterdam', 8985: 'nec-nijmegen', 8989: 'telstar', 8981: 'go-ahead-eagles', 8992: 'willem-ii-tilburg', 8987: 'psv-eindhoven', 8980: 'fortuna-sittard', 355: 'az-alkmaar', 8979: 'ado-den-haag', 8988: 'sparta-rotterdam', 377: 'feyenoord', 8983: 'groningen', 8991: 'utrecht', 8986: 'pec-zwolle', 1135: 'ajax', 8984: 'heerenveen', 8990: 'twente' } },
};
export const urlOf = (league) => `https://api.openligadb.de/getmatchdata/${LIGA[league].code}/${LIGA[league].season}`;
/** A moment in UTC as date and time on the clocks of the league's country. Their own local times are German ones. */
const local = (iso, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map((x) => [x.type, x.value])); return [`${p.year}-${p.month}-${p.day}`, `${p.hour}:${p.minute}`]; };
const some = (list) => `${list.slice(0, 3).join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}`;

/**
 * @param {{ league: string, tz: string, data: any, old: any[][], base: any[][], today: string, teams?: Record<string, string> }} o
 * base: this league's openfootball rows. old: this league's OpenLigaDB rows as we have them.
 * @returns {{ rows: any[][], problems: string[], notes: string[], results: number, corrected: number, changed: boolean }}
 */
export function judgeLiga({ league, tz, data, old, base, today, teams = LIGA[league].teams }) {
  const problems = [], notes = [], keep = (why) => ({ rows: old, problems: why, notes: [], results: 0, corrected: 0, changed: false });
  if (!Array.isArray(data)) return keep(['the answer is not a list of matches']);
  const ours = new Map(base.map((r) => [`${r[4]}|${r[5]}`, r])), strangers = new Set(), lone = [], odd = [], clash = [], rows = [], rounds = new Map();
  for (const m of data) { const k = m.group?.groupOrderID; rounds.set(k, (rounds.get(k) ?? new Set()).add(m.matchDateTimeUTC)); }
  for (const m of data) {
    const h = teams[m.team1?.teamId], a = teams[m.team2?.teamId]; if (!h) strangers.add(m.team1?.teamName); if (!a) strangers.add(m.team2?.teamName); if (!h || !a) continue;
    const name = `${h} v ${a}`, r = ours.get(`${h}|${a}`); if (!r) { lone.push(name); continue; }
    if (Number.isNaN(Date.parse(m.matchDateTimeUTC))) { odd.push(`${name}, date`); continue; }
    const [date, time] = local(m.matchDateTimeUTC, tz), score = (id) => { const x = m.matchResults?.find((y) => y.resultTypeID === id); return x ? [x.pointsTeam1, x.pointsTeam2] : null; }, ok = (s) => s.every((n) => Number.isInteger(n) && n >= 0 && n <= 20);
    if (m.matchIsFinished) {
      const ft = score(2);
      if (!ft || !ok(ft) ) { odd.push(`${name}, ${ft?.join('-') ?? 'no score'}`); continue; }
      if (date > today) { odd.push(`${name}, a result before the match`); continue; }
      if (r[6] && r[6].join() !== ft.join()) clash.push(`${name}: openfootball ${r[6].join('-')}, OpenLigaDB ${ft.join('-')}`);
      rows.push([league, h, a, date, time, ft]);
    } else if (rounds.get(m.group?.groupOrderID).size > 1 && date >= today) rows.push([league, h, a, date, time, null]); // one time for a whole round is only a placeholder
  }
  if (strangers.size) problems.push(`clubs we do not know: ${some([...strangers])}`);
  if (lone.length) problems.push(`matches that are not in the fixture list: ${some(lone)}`);
  if (odd.length) problems.push(`values that cannot be right: ${some(odd)}`);
  if (data.length < base.length * 0.95) problems.push(`only ${data.length} matches, and the league has ${base.length}`);
  if (clash.length > 3) problems.push(`too many scores that differ from openfootball (${clash.length}): ${some(clash)}`); else if (clash.length) notes.push(`openfootball's score is kept: ${clash.join('; ')}`);
  const id = (r) => `${r[1]} v ${r[2]}`, now = new Map(rows.filter((r) => r[5]).map((r) => [id(r), r[5].join('-')])), had = old.filter((r) => r[5]), lost = had.filter((r) => !now.has(id(r))).map(id), corrected = had.filter((r) => now.has(id(r)) && now.get(id(r)) !== r[5].join('-')).map((r) => `${id(r)} ${r[5].join('-')} is now ${now.get(id(r))}`);
  if (lost.length) problems.push(`results we have are missing: ${some(lost)}`);
  if (corrected.length > Math.max(3, had.length * 0.05)) problems.push(`too many changed scores at once (${corrected.length}): ${some(corrected)}`); else if (corrected.length) notes.push(`corrected: ${corrected.join('; ')}`);
  const busy = new Set(), twice = []; for (const r of overlay(base, rows)) for (const c of [r[4], r[5]]) { const k = `${r[2]}|${c}`; if (busy.has(k)) twice.push(`${c} on ${r[2]}`); busy.add(k); }
  if (twice.length) problems.push(`a club plays twice in one day: ${some(twice)}`);
  if (problems.length) return keep(problems);
  const before = new Set(had.map(id)); rows.sort((x, y) => `${x[3]}${x[4]}${x[1]}`.localeCompare(`${y[3]}${y[4]}${y[1]}`));
  return { rows, problems, notes, results: [...now.keys()].filter((k) => !before.has(k) && !ours.get(k.replace(' v ', '|'))[6]).length, corrected: corrected.length, changed: JSON.stringify(rows) !== JSON.stringify(old) };
}
