// Prints the parts of a saved article that matter for a story: infobox facts, then sentences about football history.
import fs from 'node:fs';
const want = process.argv[2], cap = Number(process.argv[3] ?? 5000);
const keep = /\b(1[89]\d\d|20\d\d|attendance|capacity|record|derby|disaster|killed|died|crush|final|opened|built|architect|named|renam|roof|stand|tier|nickname|altitude|metres|renovat|demolish|rebuil)\b/i, drop = /concert|tour\b|boxing|wrestl|NFL|Super Bowl|WrestleMania|monster|speedway|parking|album|singer|band\b|mass\b|ticket|conference|rugby league|UFC|Eucharist|Jackson|Madonna|U2|Coldplay|Rolling Stones|metro line|bus /i;
for (const f of fs.readdirSync('data/raw/stories')) {
  const j = JSON.parse(fs.readFileSync(`data/raw/stories/${f}`, 'utf8')); if (!want.split(',').some((w) => j.page.toLowerCase().includes(w.toLowerCase()))) continue;
  const box = (j.wikitext ?? '').split('\n').filter((l) => /^\s*\|\s*(fullname|former_names|opened|expanded|renovated|surface|capacity|seating_capacity|record_attendance|architect|construction_cost|broke_ground|built|closed|owner|website|url|tenants|nickname|roof|elevation|dimensions)\s*=/.test(l)).map((l) => l.replace(/<ref[^>]*\/>|<ref[\s\S]*?(<\/ref>|$)/g, '').replace(/\{\{(?:start date|Start date)[^|]*\|([^}]*)\}\}/g, '$1').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').trim().slice(0, 200)).join('\n');
  console.log(`\n##### ${j.page} (${f}) rev ${j.rev}\n${box}`);
  let n = 0, sec = 0; const per = Number(process.argv[4] ?? 750); const all = j.text.length < cap * 1.2;
  for (const p of j.text.split('\n')) { if (/^=+/.test(p)) { if (/concert|music|transport|see also|references|external|notes|gallery/i.test(p)) continue; sec = 0; console.log(p.replace(/=/g, '').trim() + ':'); continue; }
    for (const s of p.split(/(?<=[.!?])\s+(?=[A-Z"“])/)) { if (!s.trim() || n > cap) continue; if (!all && (!keep.test(s) || drop.test(s))) continue; if (!all && sec > per) continue; sec += s.length; n += s.length; console.log(s.trim()); } }
}
