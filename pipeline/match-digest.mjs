import fs from 'node:fs';
const P = JSON.parse(fs.readFileSync('data/raw/pages.json', 'utf8')), T = JSON.parse(fs.readFileSync('pipeline/story-pages.json', 'utf8'));
const clean = (s) => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?(<\/ref>|$)/g, '').replace(/<!--.*?-->/g, '').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/<br ?\/?>/g, '; ').replace(/'''?|&nbsp;/g, '').replace(/\{\{(?:start date|flagicon|nowrap|small|dts)[^|}]*\|?([^}]*)\}\}/gi, '$1').trim();
const sect = process.argv[2], a = Number(process.argv[3] ?? 0), b = Number(process.argv[4] ?? 999), len = Number(process.argv[5] ?? 420);
for (const t of T[sect].slice(a, b)) { const p = P[t]; if (!p || p.missing) continue; const f = {}; for (const l of (p.wikitext ?? '').split('\n').slice(0, 90)) { const m = /^\s*\|\s*(date|stadium|attendance|team1score|team2score|team1|team2|penalties1score|penalties2score|capacity|elevation|opened)\s*=\s*(.*)/.exec(l); if (m && !f[m[1]]) f[m[1]] = clean(m[2]).slice(0, 70); }
  console.log(`# ${p.page} | ${Object.values(f).join(' | ')}\n${(p.text ?? '').replace(/\s+/g, ' ').slice(0, len)}`); }
