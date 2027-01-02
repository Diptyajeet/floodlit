// npm run fixtures:refresh: fetches the newest openfootball files and updates data/fixtures/openfootball.json.
// Each league is judged alone. One that fails a check keeps the data it has, and the others still update.
// Exit code: 0 when it ran, even if a league was refused (the report says so); 1 when it could not run at all.
import fs from 'node:fs';
import { LEAGUES } from './leagues.mjs';
import { judge } from './refresh-rules.mjs';
const FILE = 'data/fixtures/openfootball.json', dry = process.argv.includes('--dry');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const today = new Date().toISOString().slice(0, 10), now = read(FILE);
const ids = new Map(read('data/clubs.json').map((c) => [`${c.league}|${c.fullName}`, c.id]));

async function get(file) {
  for (let turn = 1; ; turn++) {
    try { const r = await fetch(`https://raw.githubusercontent.com/openfootball/${file}`, { signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`the source answered ${r.status}`); return await r.text(); }
    catch (e) { if (turn === 3) throw e; await new Promise((ok) => setTimeout(ok, turn * 2000)); }
  }
}
const all = await Promise.all(LEAGUES.map(async (l) => {
  const old = now.matches.filter((r) => r[0] === l.id);
  try { return { l, ...judge({ league: l.id, old, text: await get(l.file), idOf: (n) => ids.get(`${l.id}|${n}`), today }) }; }
  catch (e) { return { l, rows: old, problems: [`could not be fetched: ${e.message}`], notes: [], results: 0, corrected: 0, changed: false }; }
}));

const changed = all.some((x) => x.changed), results = all.reduce((n, x) => n + x.results, 0), refused = all.filter((x) => x.problems.length);
const newest = (rows) => rows.reduce((d, r) => (r[6] && r[2] > d ? r[2] : d), '');
const report = [
  `${changed ? 'Updated' : 'Nothing new'}: ${results} new result${results === 1 ? '' : 's'}, ${refused.length} of ${all.length} leagues refused.`, '',
  '| League | State | New results | Newest result |', '|---|---|---|---|',
  ...all.map((x) => `| ${x.l.name} | ${x.problems.length ? 'kept as it was' : x.changed ? 'updated' : 'no change'} | ${x.results} | ${newest(x.rows) || 'none'} |`),
  ...all.flatMap((x) => [...x.problems.map((p) => `- **${x.l.name}, not updated:** ${p}`), ...x.notes.map((n) => `- ${x.l.name}: ${n}`)]).map((s, i) => (i ? s : `\n${s}`)),
].join('\n');
console.log(report);
if (changed && !dry) {
  fs.writeFileSync(`${FILE}.new`, `{"checkedOn":"${today}","matches":[\n${all.flatMap((x) => x.rows).map((r) => JSON.stringify(r)).join(',\n')}\n]\n}`);
  fs.renameSync(`${FILE}.new`, FILE);
}
// Inside GitHub Actions: show the report on the run's page and tell the next steps what happened.
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\nresults=${results}\nrefused=${refused.length}\n`);
