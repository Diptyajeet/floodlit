// Turns pipeline/stories/*.mjs into data/flagships/*.json, and checks every number, date, score and name in each claim
// against the saved text of the sources that claim cites. Anything not found is printed. Exit code 1 if something is missing.
import fs from 'node:fs';
const P = JSON.parse(fs.readFileSync('data/raw/pages.json', 'utf8')), by = {};
for (const j of Object.values(P)) if (j.page && !j.missing) by[j.page] = j; for (const [k, j] of Object.entries(P)) if (!j.missing) by[k] = j;
for (const f of fs.readdirSync('data/raw/stories')) { const j = JSON.parse(fs.readFileSync(`data/raw/stories/${f}`, 'utf8')); by[j.page] = j; }
const only = process.argv.slice(2), ALLOW = new Set(JSON.parse(fs.readFileSync('pipeline/stories/reviewed.json', 'utf8')).map((r) => r[0] + '|' + r[1]));
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const flat = (s) => s.replace(/&nbsp;|\u00a0|\u2009/g, ' ').replace(/[’‘]/g, "'").replace(/[−–—-]/g, '–').replace(/\{\{formatnum: ?(\d+)\}\}/g, '$1').replace(/(\d),(?=\d{3})/g, '$1').normalize('NFC');
const dates = (iso) => { const [y, m, d] = iso.split('-').map(Number), M = MON[(m || 1) - 1]; if (!m) return [`${y}`]; if (!d) return [`${M} ${y}`, `${y}|${m}`, `${y}|0${m}`, M]; const z = (n) => String(n).padStart(2, '0'); return [`${d} ${M} ${y}`, `${M} ${d}, ${y}`, `${M} ${d} ${y}`, `${y}|${m}|${d}`, `${y}|${z(m)}|${z(d)}`, `${y}–${z(m)}–${z(d)}`, `${d} ${M}`, `${M} ${d}`]; };
const pages = fs.existsSync('data/story-sources.json') ? JSON.parse(fs.readFileSync('data/story-sources.json', 'utf8')) : {}; let bad = 0, claims = 0, done = 0;
for (const f of fs.readdirSync('pipeline/stories').filter((x) => /^b\d+\.mjs$/.test(x)).sort()) for (const [id, s] of Object.entries((await import(`./stories/${f}`)).default)) {
  done++; const say = (why, where) => { if (ALLOW.has(`${id}|${why}`)) return; if (!only.length || only.includes(id)) console.log(`${id}: ${why}   <- ${where.slice(0, 90)}`); bad++; };
  for (const [k, t] of Object.entries(s.sources)) { const j = by[t]; if (!j) { say(`no source page "${t}"`, k); continue; } pages[t] = { title: j.page, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(j.page.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':')}`, rev: j.rev, checked: '2027-01-01' }; }
  const check = (text, keys, date) => {
    claims++; const src = keys.split(' ').map((k) => by[s.sources[k]]).filter(Boolean), hay = flat(src.map((j) => `${j.page}\n${j.text ?? ''}\n${j.wikitext ?? ''}`).join('\n')), low = hay.toLowerCase(), plain = low.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let t = flat(String(text));
    if (date && !dates(date).filter((x) => /\d{4}|^[A-Z][a-z]+$/.test(x)).some((x) => hay.includes(x))) say(`date ${date}`, text);
    for (const m of t.matchAll(/\b(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December)( \d{4})?\b/g)) { const d = `${m[1]} ${m[2]}`, z = m[1].padStart(2, '0'), n = MON.indexOf(m[2]) + 1; if (![d, `${m[2]} ${m[1]}`, `|${n}|${m[1]}`, `|${String(n).padStart(2, '0')}|${z}`].some((x) => hay.includes(x))) say(`date ${m[0]}`, text); }
    t = t.replace(/\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)\b/g, ' ');
    for (const m of t.matchAll(/(\d{1,2})–(\d{1,2})(?!\d)/g)) { const box = src.some((j) => { const a = /team1score\s*=\s*(\d+)/.exec(j.wikitext ?? '')?.[1], b = /team2score\s*=\s*(\d+)/.exec(j.wikitext ?? '')?.[1]; return (a === m[1] && b === m[2]) || (a === m[2] && b === m[1]); }); if (!box && !hay.includes(`${m[1]}–${m[2]}`) && !hay.includes(`${m[2]}–${m[1]}`)) say(`score ${m[0]}`, text); }
    t = t.replace(/\d{1,2}–\d{1,2}(?!\d)/g, ' ');
    for (const m of t.matchAll(/\d+(\.\d+)?/g)) if (!new RegExp(`(?<!\\d)${m[0].replace('.', '\\.')}(?!\\d)`).test(hay)) say(`number ${m[0]}`, text);
    for (const m of t.matchAll(/(?<![.!?:] |^|"|^x )\b(\p{Lu}[\p{L}']+)/gu)) { const w = m[1].replace(/'s?$/, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (!plain.includes(w)) say(`name ${m[1]}`, text); }
  };
  for (const x of [s.line, s.opened, s.surface, s.home, ...(s.names ?? []), ...s.story, ...(s.fans ?? []), ...(s.hard ?? []), ...(s.future ?? [])]) if (x) check(x[0], x[1]);
  check(`${s.capacity[0]} ${s.capacity[1].replace(/as listed in 2026|2026–27/, '')}`, s.capacity[2]); for (const n of s.nights) check(`${n[1]}. ${n[2]}`, n[3], n[0]); for (const r of s.records) check(`x ${r[1]} ${r[2]}`, r[3]);
  fs.writeFileSync(`data/flagships/${id}.json`, `${JSON.stringify(s, null, 1)}\n`);
}
fs.writeFileSync('data/story-sources.json', `${JSON.stringify(Object.fromEntries(Object.entries(pages).sort()), null, 1)}\n`);
console.log(`${done} stories, ${claims} claims, ${bad} things to look at`); process.exit(bad ? 1 : 0);
