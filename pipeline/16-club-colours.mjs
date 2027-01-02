// Club colours that Wikidata lacks, read from the style of each club's box at the foot of its Wikipedia article.
// Writes pipeline/club-colours.json: id -> { colours, page, rev }. Clubs without a clear answer stay out, and get a neutral badge.
import fs from 'node:fs';
import { api } from './wiki.mjs';
const H = JSON.parse(fs.readFileSync('data/raw/build/homes.json', 'utf8')), clubs = JSON.parse(fs.readFileSync('data/clubs.json', 'utf8')), had = new Set(JSON.parse(fs.readFileSync('data/raw/wikidata/colours.json', 'utf8')).results.bindings.map((r) => r.club.value.split('/').pop()));
const need = clubs.filter((c) => !had.has(c.qid) && H.clubPage[c.qid]), out = {};
const NAMED = { white: 'ffffff', black: '000000', red: 'ff0000', blue: '0000ff', yellow: 'ffff00', green: '008000', navy: '000080', maroon: '800000', gold: 'ffd700', orange: 'ffa500' };
const hex = (s) => { const t = s.trim().toLowerCase(); if (NAMED[t]) return `#${NAMED[t]}`; const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/.exec(t); return m ? `#${m[1].length === 3 ? [...m[1]].map((x) => x + x).join('') : m[1]}` : null; };
const read = (w) => {
  const style = /\|\s*(?:title|base|above)style\s*=\s*([^\n]+)/i.exec(w)?.[1] ?? '', get = (k) => new RegExp(`(?:^|[;"\\s{|])${k}\\s*:\\s*(#[0-9a-f]{3,6}\\b|[a-z]+)`, 'i').exec(style)?.[1];
  const back = hex(get('background(?:-color)?') ?? ''), ink = hex(get('color') ?? ''), edge = hex(/(?:border|box-shadow)[^;]*?(#[0-9a-f]{3,6}\b)/i.exec(style)?.[1] ?? '');
  return back ? [...new Set([back, ink ?? edge, edge].filter(Boolean))].slice(0, 2) : null;
};
for (let i = 0; i < need.length; i += 50) {
  const part = need.slice(i, i + 50), title = (c) => `Template:${H.clubPage[c.qid]}`;
  const j = await api('en.wikipedia.org', { action: 'query', prop: 'revisions', rvprop: 'content|ids', rvslots: 'main', redirects: '1', titles: part.map(title).join('|') });
  const to = Object.fromEntries([...(j.query.normalized ?? []), ...(j.query.redirects ?? [])].map((x) => [x.from, x.to])), by = Object.fromEntries(j.query.pages.map((p) => [p.title, p]));
  for (const c of part) { let t = title(c); for (let k = 0; k < 3 && to[t]; k++) t = to[t]; const r = by[t]?.revisions?.[0], colours = r && read(r.slots.main.content); if (colours) out[c.id] = { colours, page: t, rev: r.revid }; else console.log('none:', c.name, '|', r ? (/style\s*=[^\n]*/i.exec(r.slots.main.content)?.[0] ?? 'no style').slice(0, 120) : 'no box'); }
}
fs.writeFileSync('pipeline/club-colours.json', `{\n${Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
for (const [k, v] of Object.entries(out)) console.log(k, v.colours.join(' '));
