// Downloads football stadium facts from Wikidata (CC0) in small batches. Resumable: finished parts are kept.
import { mkdir, writeFile, access } from 'node:fs/promises';
const OUT = 'data/raw/wikidata';
await mkdir(OUT, { recursive: true });
const UA = 'floodlit-build/0.1 (non-commercial open data project)';
const exists = (p) => access(p).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function query(name, sparql) {
  const file = `${OUT}/${name}.json`;
  if (await exists(file)) return console.log(name, 'kept');
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch('https://query.wikidata.org/sparql', {
      method: 'POST',
      headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ query: sparql }),
    });
    if (res.ok) {
      const text = await res.text();
      try {
        const n = JSON.parse(text).results.bindings.length;
        await writeFile(file, text);
        return console.log(name, n);
      } catch { console.log(name, 'truncated answer, attempt', attempt); }
    } else console.log(name, res.status, 'attempt', attempt);
    await sleep(Math.max(Number(res.headers.get('retry-after') ?? 0) * 1000, attempt * 5000));
  }
  console.log(name, 'FAILED');
  process.exitCode = 1;
}

// Grounds used by a football club (P115), men's or women's.
await query('club-grounds', `SELECT ?club ?clubLabel ?s ?sLabel ?coord ?cap ?open ?countryLabel ?cc ?cityLabel ?league ?leagueLabel ?end WHERE {
  ?club wdt:P31/wdt:P279* wd:Q476028 ; p:P115 ?st . ?st ps:P115 ?s . MINUS { ?st wikibase:rank wikibase:DeprecatedRank }
  OPTIONAL { ?st pq:P582 ?end }
  ?s wdt:P625 ?coord .
  OPTIONAL { ?s wdt:P1083 ?cap } OPTIONAL { ?s wdt:P1619 ?open }
  OPTIONAL { ?s wdt:P17 ?country . OPTIONAL { ?country wdt:P297 ?cc } }
  OPTIONAL { ?s wdt:P131 ?city } OPTIONAL { ?club wdt:P118 ?league }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,es,pt,fr,de,it" } }`);
await sleep(3000);
// Everything typed as an association football stadium.
await query('football-stadiums', `SELECT ?s ?sLabel ?coord ?cap ?open ?countryLabel ?cc ?cityLabel WHERE {
  ?s wdt:P31 wd:Q1154710 ; wdt:P625 ?coord .
  OPTIONAL { ?s wdt:P1083 ?cap } OPTIONAL { ?s wdt:P1619 ?open }
  OPTIONAL { ?s wdt:P17 ?country . OPTIONAL { ?country wdt:P297 ?cc } } OPTIONAL { ?s wdt:P131 ?city }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,es,pt,fr,de,it" } }`);
