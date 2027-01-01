// Home grounds of the clubs we follow, with rank and dates, so that former grounds can be told apart.
import fs from 'node:fs';
const fixes = JSON.parse(fs.readFileSync('pipeline/club-fixes.json', 'utf8'));
const qids = [...new Set([...Object.values(JSON.parse(fs.readFileSync('data/raw/build/club-qids.json', 'utf8'))).map((c) => c.qid), ...Object.values(fixes)])];
const all = [];
for (let i = 0; i < qids.length; i += 100) {
  const q = `SELECT ?club ?s ?sLabel ?rank ?start ?end ?coord ?cap ?capDate ?open ?closed WHERE { VALUES ?club { ${qids.slice(i, i + 100).map((x) => 'wd:' + x).join(' ')} }
    ?club p:P115 ?st . ?st ps:P115 ?s ; wikibase:rank ?rank . OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }
    OPTIONAL { ?s wdt:P625 ?coord } OPTIONAL { ?s p:P1083 ?cs . ?cs ps:P1083 ?cap OPTIONAL { ?cs pq:P585 ?capDate } } OPTIONAL { ?s wdt:P1619 ?open } OPTIONAL { ?s wdt:P3999 ?closed }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,es,pt,fr,de,it,nl,tr" } }`;
  const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'User-Agent': 'floodlit-build/0.1 (non-commercial open data project)', Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: q }) });
  if (!r.ok) throw new Error(`Wikidata answered ${r.status}`);
  all.push(...(await r.json()).results.bindings);
  await new Promise((x) => setTimeout(x, 2500));
}
fs.writeFileSync('data/raw/wikidata/club-details.json', JSON.stringify(all));
console.log(qids.length, 'clubs', all.length, 'rows');
