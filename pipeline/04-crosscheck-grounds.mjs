// Second opinion: reads the "ground" line of each club's English Wikipedia infobox and lists disagreements with Wikidata.
import fs from 'node:fs';
const UA = { headers: { 'User-Agent': 'floodlit-build/0.1 (non-commercial open data project)' } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(host, p) {
  for (let k = 0; k < 6; k++) {
    const r = await fetch(`https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...p }), UA);
    const t = await r.text(); try { const j = JSON.parse(t); if (r.ok && !j.error) return j; } catch { /* retried below */ }
    await sleep(Math.max(8000, 1000 * Number(r.headers.get('retry-after') ?? 0)));
  }
  throw new Error('Wikipedia kept refusing');
}
const clubs = JSON.parse(fs.readFileSync('data/raw/build/club-qids.json', 'utf8'));
const fixes = JSON.parse(fs.readFileSync('pipeline/club-fixes.json', 'utf8'));
const names = new Map(Object.values(clubs).map((c) => [c.qid, c.name])); for (const [n, q] of Object.entries(fixes)) if (!names.has(q)) names.set(q, n);
const qids = [...names.keys()], title = {}, ground = {};
for (let i = 0; i < qids.length; i += 50) {
  const j = await get('www.wikidata.org', { action: 'wbgetentities', ids: qids.slice(i, i + 50).join('|'), props: 'sitelinks', sitefilter: 'enwiki' });
  for (const [q, e] of Object.entries(j.entities)) if (e.sitelinks?.enwiki) title[q] = e.sitelinks.enwiki.title;
  await sleep(1500);
}
const back = Object.fromEntries(Object.entries(title).map(([q, t]) => [t, q])), titles = Object.values(title);
for (let i = 0; i < titles.length; i += 50) {
  const j = await get('en.wikipedia.org', { action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: '0', titles: titles.slice(i, i + 50).join('|') });
  for (const p of j.query.pages) {
    const txt = p.revisions?.[0]?.slots.main.content ?? '';
    const g = /\|\s*(?:ground|stadium)\s*=\s*(.+)/i.exec(txt)?.[1] ?? '';
    ground[back[p.title]] = { page: p.title, rev: p.revisions?.[0]?.revid, links: [...g.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)].map((m) => [m[1], m[2] ?? m[1]]), raw: g.slice(0, 160), capacity: (/\|\s*capacity\s*=\s*(.+)/i.exec(txt)?.[1] ?? '').replace(/<ref[\s\S]*/, '').slice(0, 60) };
  }
  await sleep(1500);
}
fs.writeFileSync('data/raw/build/wikipedia-grounds.json', JSON.stringify(ground, null, 1));
// Resolve the linked ground articles to Wikidata items, so the comparison is by identity and not by spelling.
const pages = [...new Set(Object.values(ground).flatMap((g) => g.links.slice(0, 2).map((l) => l[0].split('#')[0])))], map = {};
for (let i = 0; i < pages.length; i += 50) {
  const j = await get('en.wikipedia.org', { action: 'query', prop: 'pageprops|coordinates', ppprop: 'wikibase_item', redirects: '1', colimit: 'max', titles: pages.slice(i, i + 50).join('|') });
  const red = Object.fromEntries([...(j.query.normalized ?? []), ...(j.query.redirects ?? [])].map((r) => [r.from, r.to]));
  const by = Object.fromEntries(j.query.pages.map((p) => [p.title, p]));
  for (const t of pages.slice(i, i + 50)) { let x = t; for (let k = 0; k < 3 && red[x]; k++) x = red[x]; const p = by[x]; map[t] = { page: x, qid: p?.pageprops?.wikibase_item, lat: p?.coordinates?.[0]?.lat, lng: p?.coordinates?.[0]?.lon }; }
  await sleep(1500);
}
fs.writeFileSync('data/raw/build/ground-pages.json', JSON.stringify(map, null, 1));
const det = JSON.parse(fs.readFileSync('data/raw/wikidata/club-details.json', 'utf8')), wd = {};
for (const r of det) if (!r.end && !r.closed && !r.rank.value.endsWith('DeprecatedRank')) ((wd[r.club.value.split('/').pop()] ??= {})[r.s.value.split('/').pop()] = r.sLabel.value);
let same = 0;
for (const [q, n] of names) {
  const g = ground[q], wp = (g?.links ?? []).map((l) => map[l[0].split('#')[0]]).filter((x) => x?.qid && (x.lat || wd[q]?.[x.qid]));
  const first = wp[0]; if (first && wd[q]?.[first.qid]) { same++; continue; }
  console.log(`${n} ${q} | WD ${Object.values(wd[q] ?? {}).join(' / ') || '-'} | WP ${first ? `${first.page} ${first.qid} ${first.lat},${first.lng}` : g?.raw || 'none'}`);
}
console.log(same, 'of', names.size, 'agree');
