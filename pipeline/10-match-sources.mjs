// Saves the opening text and infobox of each match, derby and tournament article used in the stories. Resumable, one polite request at a time.
import fs from 'node:fs';
import { api } from './wiki.mjs';
const T = JSON.parse(fs.readFileSync('pipeline/story-pages.json', 'utf8')), F = 'data/raw/pages.json';
const out = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {};
const all = [...new Set(Object.values(T).flat())].filter((t) => !out[t]);
for (let i = 0; i < all.length; i += 15) {
  const part = all.slice(i, i + 15), got = {}; let red = {}, cont = {};
  do {
    const j = await api('en.wikipedia.org', { action: 'query', prop: 'extracts|revisions|pageprops', ppprop: 'wikibase_item', exintro: '1', explaintext: '1', exlimit: '20', rvprop: 'ids|timestamp|content', rvslots: 'main', redirects: '1', titles: part.join('|'), ...cont });
    for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) red[r.from] = r.to;
    for (const p of j.query.pages ?? []) { const g = (got[p.title] ??= { page: p.title }); if (p.missing) g.missing = true; if (p.pageprops) g.qid = p.pageprops.wikibase_item; if (p.extract) g.text = p.extract; if (p.revisions) { g.rev = p.revisions[0].revid; g.at = p.revisions[0].timestamp; g.wikitext = p.revisions[0].slots.main.content; } }
    cont = j.continue ?? null;
  } while (cont);
  for (const t of part) { let x = t; for (let k = 0; k < 3 && red[x]; k++) x = red[x]; if (got[x]) out[t] = got[x]; }
  fs.writeFileSync(F, JSON.stringify(out)); console.log(i + part.length, '/', all.length, part.filter((t) => !out[t] || out[t].missing).join(' ; '));
}
