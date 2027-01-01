// Saves the plain text of each flagship's English Wikipedia article, with its revision, for research and for the claim check.
import fs from 'node:fs';
import { api } from './wiki.mjs';
const H = JSON.parse(fs.readFileSync('data/raw/build/homes.json', 'utf8')).flagships;
fs.mkdirSync('data/raw/stories', { recursive: true });
for (const [name, x] of Object.entries(H)) {
  const f = `data/raw/stories/${x.qid}.json`; if (fs.existsSync(f)) continue;
  const j = await api('en.wikipedia.org', { action: 'query', prop: 'extracts|revisions|extlinks', explaintext: '1', rvprop: 'ids|timestamp|content', rvslots: 'main', titles: x.page, ellimit: '500' });
  const p = j.query.pages[0];
  fs.writeFileSync(f, JSON.stringify({ name, page: p.title, rev: p.revisions[0].revid, at: p.revisions[0].timestamp, text: p.extract, wikitext: p.revisions[0].slots.main.content, links: (p.extlinks ?? []).map((l) => l.url) }));
  console.log(name, p.extract.length);
}
