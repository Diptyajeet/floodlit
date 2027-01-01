// Connects every club in the fixture files to its Wikidata item, by country and name. Prints weak matches for review.
import fs from 'node:fs';
import { LEAGUES } from './leagues.mjs';
import { parseFootballTxt } from './football-txt.mjs';
const fixes = JSON.parse(fs.readFileSync('pipeline/club-fixes.json', 'utf8'));
const rows = JSON.parse(fs.readFileSync('data/raw/wikidata/club-grounds.json', 'utf8')).results.bindings;
const norm = (s) => s.replace(/\b(\p{L})\.(?=\p{L}\b)/gu, '$1').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set('fc cf sc ac as afc club de do da the 1 futbol futebol football clube calcio sv ss us cd ud rc ca ec cr se sk fk bv sad esporte sport sporting deportivo if kv krc rsc kaa kvc'.split(' '));
const toks = (s) => { const t = norm(s).split(' '); const k = t.filter((x) => !STOP.has(x) && !/^\d+$/.test(x)); return k.length ? k : t; };
const BAD = /\bW\.?F\.?C|\bL\.F\.C|billiards|basket|handball|^Jong|FC C$|women|femen|femin|ladies|reserve|youth|academy|under|\bU-?\d\d|\bB$|\bII$|\bA2$|frauen|juvenil|castilla|NLA|Montserrat/i;
const clubs = new Map();
for (const r of rows) {
  const id = r.club.value.split('/').pop();
  const c = clubs.get(id) ?? { id, name: r.clubLabel.value, cc: new Set(), leagues: new Set(), n: 0 };
  if (r.cc) c.cc.add(r.cc.value); if (/Netherlands/.test(r.countryLabel?.value ?? '')) c.cc.add('NL'); if (r.leagueLabel) c.leagues.add(r.leagueLabel.value); c.n++;
  clubs.set(id, c);
}
const out = {}; const weak = [];
for (const l of LEAGUES) {
  const { matches } = parseFootballTxt(fs.readFileSync(`data/raw/of/${l.id}.txt`, 'utf8'));
  for (const name of [...new Set(matches.flatMap((m) => [m.home, m.away]))].sort()) {
    const key = `${l.id}|${name}`;
    if (fixes[name]) { out[key] = { league: l.id, name, qid: fixes[name] }; continue; }
    const want = toks(name);
    const scored = [...clubs.values()].filter((c) => c.cc.has(l.cc) && !BAD.test(c.name)).map((c) => {
      const t = toks(c.name); const hit = want.filter((x) => t.includes(x)).length;
      const inLeague = [...c.leagues].some((x) => norm(x).includes(norm(l.name).split(' ')[0]) || norm(l.name).includes(norm(x)));
      return { c, s: (2 * hit) / (want.length + t.length) + (norm(c.name) === norm(name) ? 0.5 : 0) + (hit && inLeague ? 0.6 : 0) + Math.min(c.n, 5) / 100 };
    }).sort((a, b) => b.s - a.s);
    const [a, b] = scored;
    if (a && a.s > 0.7) out[key] = { league: l.id, name, qid: a.c.id, wd: a.c.name };
    if (!a || a.s < 1.2 || (b && a.s - b.s < 0.15)) weak.push(`${l.id} ${name} => ${a ? `${a.c.name} ${a.c.id} ${a.s.toFixed(2)} {${[...a.c.leagues].slice(0, 2)}}` : '-'} || ${b ? `${b.c.name} ${b.c.id} ${b.s.toFixed(2)}` : '-'}`);
  }
}
fs.mkdirSync('data/raw/build', { recursive: true });
fs.writeFileSync('data/raw/build/club-qids.json', JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, 'clubs connected;', weak.length, 'weak'); console.log(weak.join('\n'));
