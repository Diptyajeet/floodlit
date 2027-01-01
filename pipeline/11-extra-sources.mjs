// Full text of a few more articles that the stories or checks need.
import fs from 'node:fs';
import { api } from './wiki.mjs';
const F = 'data/raw/pages.json', out = JSON.parse(fs.readFileSync(F, 'utf8'));
for (const t of process.argv.slice(2)) { if (out[t]?.full) continue;
  const j = await api('en.wikipedia.org', { action: 'query', prop: 'extracts|revisions|pageprops', ppprop: 'wikibase_item', explaintext: '1', rvprop: 'ids|timestamp|content', rvslots: 'main', redirects: '1', titles: t });
  const p = j.query.pages[0]; if (p.missing) { console.log('missing', t); continue; }
  out[t] = { page: p.title, qid: p.pageprops?.wikibase_item, text: p.extract, rev: p.revisions[0].revid, at: p.revisions[0].timestamp, wikitext: p.revisions[0].slots.main.content, full: true };
  fs.writeFileSync(F, JSON.stringify(out)); console.log('ok', p.title, p.extract.length);
}
