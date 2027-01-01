// Decides the current home ground of every followed club and downloads facts for those grounds and the flagships.
import fs from 'node:fs';
import { resolvePages, sparql } from './wiki.mjs';
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const clubs = read('data/raw/build/club-qids.json'), fixes = read('pipeline/club-fixes.json'), ov = read('pipeline/home-overrides.json');
const ground = read('data/raw/build/wikipedia-grounds.json'), pages = read('data/raw/build/ground-pages.json'), det = read('data/raw/wikidata/club-details.json');
const names = new Map(Object.values(clubs).map((c) => [c.qid, c])); for (const [n, q] of Object.entries(fixes)) if (!names.has(q)) names.set(q, { qid: q, name: n });
const want = [...new Set([...Object.values(ov.set).filter((v) => /^W[PD]:/.test(v)).map((v) => v.slice(3)), ...read('pipeline/flagships.json'), 'GMC Athletic Stadium', 'Khuman Lampak Main Stadium', 'Kalinga Stadium', 'Jawaharlal Nehru Stadium (Shillong)'])];
const extra = await resolvePages(want);
const miss = want.filter((w) => !extra[w].qid); if (miss.length) console.log('no item:', miss.join(', '));
const live = {}; for (const r of det) if (!r.end && !r.closed && !r.rank.value.endsWith('DeprecatedRank')) (live[r.club.value.split('/').pop()] ??= new Set()).add(r.s.value.split('/').pop());
const home = {};
for (const [q] of names) {
  const s = ov.set[q];
  const wp = (ground[q]?.links ?? []).map((l) => pages[l[0].split('#')[0]]).filter((x) => x?.qid);
  if (s) home[q] = /^W[PD]:/.test(s) ? extra[s.slice(3)]?.qid : s;
  else if (ov.wp.includes(q)) home[q] = wp[0]?.qid;
  else home[q] = wp.find((x) => live[q]?.has(x.qid))?.qid ?? [...(live[q] ?? [])][0];
}
const title = {}; for (const p of [...Object.values(pages), ...Object.values(extra)]) if (p.qid) title[p.qid] = p;
const ids = [...new Set([...Object.values(home), ...Object.values(extra).map((e) => e.qid)].filter(Boolean))];
const facts = [];
for (let i = 0; i < ids.length; i += 120) facts.push(...await sparql(`SELECT ?s ?sLabel ?coord ?cap ?capDate ?capRank ?open ?cc ?countryLabel ?web ?surfaceLabel WHERE { VALUES ?s { ${ids.slice(i, i + 120).map((x) => 'wd:' + x).join(' ')} }
  OPTIONAL { ?s wdt:P625 ?coord } OPTIONAL { ?s p:P1083 ?c . ?c ps:P1083 ?cap ; wikibase:rank ?capRank OPTIONAL { ?c pq:P585 ?capDate } } OPTIONAL { ?s wdt:P1619 ?open } OPTIONAL { ?s wdt:P17 ?country . OPTIONAL { ?country wdt:P297 ?cc } } OPTIONAL { ?s wdt:P856 ?web } OPTIONAL { ?s wdt:P765 ?surface }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,es,pt,fr,de,it" } }`));
fs.writeFileSync('data/raw/build/homes.json', JSON.stringify({ home, title, flagships: Object.fromEntries(read('pipeline/flagships.json').map((f) => [f, extra[f]])), clubPage: Object.fromEntries(Object.entries(ground).map(([q, g]) => [q, g.page])), facts }, null, 1));
const un = [...names].filter(([q]) => !home[q]).map(([q, c]) => `${c.name} ${q}`);
console.log(names.size, 'clubs', ids.length, 'grounds', facts.length, 'rows; no home:', un.join(', ') || 'none');
const noCoord = ids.filter((i) => !facts.some((f) => f.s.value.endsWith('/' + i) && f.coord)); console.log('no coordinates:', noCoord.map((i) => i + ' ' + title[i]?.page + ' ' + title[i]?.lat).join(', ') || 'none');
console.log(Object.entries(extra).slice(-48).map(([k, v]) => `${k}=${v.qid}@${v.lat?.toFixed(3)},${v.lng?.toFixed(3)}`).join('; '));
