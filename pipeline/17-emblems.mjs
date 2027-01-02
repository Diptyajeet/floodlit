// Flags and national-team grounds. Usage: node pipeline/17-emblems.mjs <folder of the unpacked flag-icons package>
// Writes public/flags/*.svg, data/flags.json (country -> file) and data/national-grounds.json (stadium -> true).
import fs from 'node:fs';
import { sparql } from './wiki.mjs';
const from = process.argv[2], stadiums = JSON.parse(fs.readFileSync('data/stadiums.json', 'utf8')), lines = (o) => `{\n${Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`;
// Names that the flag set writes differently. Chinese Taipei plays under its own flag, which the set does not have, so it gets none.
const SAME = { 'IR Iran': 'ir', 'Korea Republic': 'kr', 'Korea DPR': 'kp', 'Republic of Ireland': 'ie', Palestine: 'ps', 'United States': 'us', 'DR Congo': 'cd', Congo: 'cg', 'Cape Verde': 'cv', 'São Tomé and Príncipe': 'st', Brunei: 'bn', 'British Virgin Islands': 'vg', "Côte d'Ivoire": 'ci' };
const list = JSON.parse(fs.readFileSync(`${from}/country.json`, 'utf8')), code = new Map(list.map((c) => [c.name, c.code])), flags = {}, none = [];
for (const c of [...new Set(stadiums.map((s) => s.country))].sort()) { const k = SAME[c] ?? code.get(c); if (k) flags[c] = k; else none.push(c); }
fs.mkdirSync('public/flags', { recursive: true });
// A width and a height, so that every browser can also draw the flag on a canvas.
for (const k of new Set(Object.values(flags))) fs.writeFileSync(`public/flags/${k}.svg`, fs.readFileSync(`${from}/flags/4x3/${k}.svg`, 'utf8').replace('<svg ', '<svg width="640" height="480" '));
fs.copyFileSync(`${from}/LICENSE`, 'public/flags/LICENSE.txt'); fs.writeFileSync('data/flags.json', lines(flags));
console.log(Object.keys(flags).length, 'flags; none for:', none.join(', '));
// Q6979593: national association football team, and its more exact kinds. Homes with an end date are left out.
const kinds = (await sparql('SELECT ?c WHERE { ?c wdt:P279* wd:Q6979593 }')).map((r) => `wd:${r.c.value.split('/').pop()}`).join(' ');
const ask = (path) => sparql(`SELECT DISTINCT ?s ?teamLabel WHERE { VALUES ?kind { ${kinds} } ?team wdt:P31 ?kind. ${path} FILTER NOT EXISTS { ?x pq:P582 ?end } ?team rdfs:label ?teamLabel. FILTER(LANG(?teamLabel) = "en") }`);
const rows = [...(await ask('?team p:P115 ?x. ?x ps:P115 ?s.')), ...(await ask('?x ps:P466 ?team. ?s p:P466 ?x.'))];
const byQ = new Map(stadiums.map((s) => [s.qid, s])), teams = {};
for (const r of rows) { const s = byQ.get(r.s.value.split('/').pop()); if (s) (teams[s.id] ??= new Set()).add(r.teamLabel.value); }
// The stories name these as national-team grounds, each with its source on the page. Other grounds with a story get no such line.
const told = ['azadi-stadium', 'cairo-international-stadium', 'estadio-azteca', 'estadio-centenario', 'estadio-hernando-siles', 'estadio-monumental', 'fnb-stadium', 'gelora-bung-karno-stadium', 'king-fahd-sports-city-stadium', 'lusail-stadium', 'seoul-world-cup-stadium', 'stadium-australia', 'wembley-stadium'];
const out = {}, odd = []; for (const s of stadiums) { if (told.includes(s.id)) out[s.id] = 'story'; else if (s.tier !== 'A' && teams[s.id]) { const own = [...teams[s.id]].filter((t) => t.toLowerCase().includes(s.country.toLowerCase().replace(/^ir |^korea /, '').split(' ')[0])); if (own.length && !(s.country === 'United States' && /Virgin/.test(own.join()))) out[s.id] = 'wikidata'; else odd.push(`${s.name} (${s.country}): ${[...teams[s.id]]}`); } }
fs.writeFileSync('data/national-grounds.json', lines(out)); console.log(Object.keys(out).length, 'national-team grounds'); console.log('left out, another country:', odd.join(' | '));
console.log(stadiums.filter((s) => out[s.id] && s.tier !== 'C').map((s) => `${s.name} (${s.country})`).join('; '));
