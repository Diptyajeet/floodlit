const UA = { 'User-Agent': 'floodlit-build/0.1 (non-commercial open data project)' };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** One polite request at a time, waiting as long as the server asks. */
export async function api(host, p) {
  for (let k = 0; k < 7; k++) {
    const r = await fetch(`https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...p }), { headers: UA });
    const t = await r.text(); try { const j = JSON.parse(t); if (r.ok && !j.error) { await sleep(1200); return j; } } catch { /* retried */ }
    await sleep(Math.max(8000, 1000 * Number(r.headers.get('retry-after') ?? 0)));
  }
  throw new Error(`${host} kept refusing`);
}
/** Article titles to current title, Wikidata item and coordinates, following redirects. */
export async function resolvePages(titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const part = titles.slice(i, i + 50);
    const j = await api('en.wikipedia.org', { action: 'query', prop: 'pageprops|coordinates', ppprop: 'wikibase_item', redirects: '1', colimit: 'max', titles: part.join('|') });
    const red = Object.fromEntries([...(j.query.normalized ?? []), ...(j.query.redirects ?? [])].map((r) => [r.from, r.to]));
    const by = Object.fromEntries(j.query.pages.map((x) => [x.title, x]));
    for (const t of part) { let x = t; for (let k = 0; k < 3 && red[x]; k++) x = red[x]; const g = by[x]; out[t] = { page: x, qid: g?.pageprops?.wikibase_item ?? null, lat: g?.coordinates?.[0]?.lat ?? null, lng: g?.coordinates?.[0]?.lon ?? null }; }
  }
  return out;
}
export async function sparql(query) {
  for (let k = 0; k < 4; k++) {
    const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query }) });
    if (r.ok) { await sleep(2000); return (await r.json()).results.bindings; }
    await sleep(Math.max(8000, 1000 * Number(r.headers.get('retry-after') ?? 0)));
  }
  throw new Error('Wikidata kept refusing');
}
