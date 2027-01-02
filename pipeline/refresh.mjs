// npm run fixtures:refresh: fetches the newest openfootball files, then OpenLigaDB for the leagues listed in openligadb.mjs.
// The two stay in separate files, because OpenLigaDB has a licence of its own (ODbL).
// Each league is judged alone. One that fails a check keeps the data it has, and the others still update.
// Exit code: 0 when it ran, even if a league was refused (the report says so); 1 when it could not run at all.
import fs from 'node:fs';
import { LEAGUES } from './leagues.mjs';
import { judgeLiga, LIGA, urlOf } from './openligadb.mjs';
import { judge } from './refresh-rules.mjs';
const FILE = 'data/fixtures/openfootball.json', FILE2 = 'data/fixtures/openligadb.json', dry = process.argv.includes('--dry');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const today = new Date().toISOString().slice(0, 10), now = read(FILE), now2 = read(FILE2);
const ids = new Map(read('data/clubs.json').map((c) => [`${c.league}|${c.fullName}`, c.id]));

async function get(url) {
  for (let turn = 1; ; turn++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`the source answered ${r.status}`); return await r.text(); }
    catch (e) { if (turn === 3) throw e; await new Promise((ok) => setTimeout(ok, turn * 2000)); }
  }
}
const all = await Promise.all(LEAGUES.map(async (l) => {
  const old = now.matches.filter((r) => r[0] === l.id);
  try { return { l, ...judge({ league: l.id, old, text: await get(`https://raw.githubusercontent.com/openfootball/${l.file}`), idOf: (n) => ids.get(`${l.id}|${n}`), today }) }; }
  catch (e) { return { l, rows: old, problems: [`could not be fetched: ${e.message}`], notes: [], results: 0, corrected: 0, changed: false }; }
}));

const more = await Promise.all(Object.keys(LIGA).map(async (id) => {
  const l = { name: `${LEAGUES.find((x) => x.id === id).name}, OpenLigaDB` }, old = now2.matches.filter((r) => r[0] === id), base = all.find((x) => x.l.id === id).rows;
  try { return { l, liga: true, ...judgeLiga({ league: id, tz: LEAGUES.find((x) => x.id === id).tz, data: JSON.parse(await get(urlOf(id))), old, base, today }) }; }
  catch (e) { return { l, liga: true, rows: old, problems: [`could not be read: ${e.message}`], notes: [], results: 0, corrected: 0, changed: false }; }
}));
const first = all.some((x) => x.changed), second = more.some((x) => x.changed); all.push(...more);

const changed = all.some((x) => x.changed), results = all.reduce((n, x) => n + x.results, 0), refused = all.filter((x) => x.problems.length);
const newest = (x) => x.rows.reduce((d, r) => { const [ft, date] = x.liga ? [r[5], r[3]] : [r[6], r[2]]; return ft && date > d ? date : d; }, '');
const report = [
  `${changed ? 'Updated' : 'Nothing new'}: ${results} new result${results === 1 ? '' : 's'}, ${refused.length} of ${all.length} lists refused.`, '',
  '| List | State | New results | Newest result |', '|---|---|---|---|',
  ...all.map((x) => `| ${x.l.name} | ${x.problems.length ? 'kept as it was' : x.changed ? 'updated' : 'no change'} | ${x.results} | ${newest(x) || 'none'} |`),
  ...all.flatMap((x) => [...x.problems.map((p) => `- **${x.l.name}, not updated:** ${p}`), ...x.notes.map((n) => `- ${x.l.name}: ${n}`)]).map((s, i) => (i ? s : `\n${s}`)),
].join('\n');
console.log(report);
const save = (file, head, rows) => { fs.writeFileSync(`${file}.new`, `{${head}"checkedOn":"${today}","matches":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n}`); fs.renameSync(`${file}.new`, file); };
if (first && !dry) save(FILE, '', all.filter((x) => !x.liga).flatMap((x) => x.rows));
if (second && !dry) save(FILE2, '"source":"OpenLigaDB, https://www.openligadb.de","licence":"Open Database License (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/",', more.flatMap((x) => x.rows));
// Inside GitHub Actions: show the report on the run's page and tell the next steps what happened.
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\nresults=${results}\nrefused=${refused.length}\n`);
