// Turns pipeline/stories/*.mjs into data/flagships/*.json, and checks every number, date, score and name in each claim
// against the saved text of the sources that claim cites. Anything not found is printed. Exit code 1 if something is missing.
import fs from 'node:fs';
import { checkClaim, pageOf, pageRecord } from './claims.mjs';
const only = process.argv.slice(2), ALLOW = new Set(JSON.parse(fs.readFileSync('pipeline/stories/reviewed.json', 'utf8')).map((r) => r[0] + '|' + r[1]));
const pages = fs.existsSync('data/story-sources.json') ? JSON.parse(fs.readFileSync('data/story-sources.json', 'utf8')) : {}; let bad = 0, claims = 0, done = 0;
for (const f of fs.readdirSync('pipeline/stories').filter((x) => /^b\d+\.mjs$/.test(x)).sort()) for (const [id, s] of Object.entries((await import(`./stories/${f}`)).default)) {
  done++; const say = (why, where) => { if (ALLOW.has(`${id}|${why}`)) return; if (!only.length || only.includes(id)) console.log(`${id}: ${why}   <- ${where.slice(0, 90)}`); bad++; };
  for (const [k, t] of Object.entries(s.sources)) { const j = pageOf(t); if (!j) { say(`no source page "${t}"`, k); continue; } pages[t] = pageRecord(j); }
  const check = (text, keys, date) => { claims++; checkClaim(text, keys, s.sources, say, date); };
  for (const x of [s.line, s.opened, s.surface, s.home, ...(s.names ?? []), ...s.story, ...(s.fans ?? []), ...(s.hard ?? []), ...(s.future ?? [])]) if (x) check(x[0], x[1]);
  check(`${s.capacity[0]} ${s.capacity[1].replace(/as listed in 2026|2026–27/, '')}`, s.capacity[2]); for (const n of s.nights) check(`${n[1]}. ${n[2]}`, n[3], n[0]); for (const r of s.records) check(`x ${r[1]} ${r[2]}`, r[3]);
  fs.writeFileSync(`data/flagships/${id}.json`, `${JSON.stringify(s, null, 1)}\n`);
}
fs.writeFileSync('data/story-sources.json', `${JSON.stringify(Object.fromEntries(Object.entries(pages).sort()), null, 1)}\n`);
console.log(`${done} stories, ${claims} claims, ${bad} things to look at`); process.exit(bad ? 1 : 0);
