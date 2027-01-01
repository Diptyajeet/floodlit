// Checks a written claim against the saved text of the sources it cites: every number, date, score and name must be there.
import fs from 'node:fs';
const P = JSON.parse(fs.readFileSync('data/raw/pages.json', 'utf8')), by = {};
for (const j of Object.values(P)) if (j.page && !j.missing) by[j.page] = j; for (const [k, j] of Object.entries(P)) if (!j.missing) by[k] = j;
for (const f of fs.readdirSync('data/raw/stories')) { const j = JSON.parse(fs.readFileSync(`data/raw/stories/${f}`, 'utf8')); by[j.page] = j; }
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const flat = (s) => s.replace(/&nbsp;|\u00a0|\u2009/g, ' ').replace(/[’‘]/g, "'").replace(/[−–—-]/g, '–').replace(/\{\{formatnum: ?(\d+)\}\}/g, '$1').replace(/(\d),(?=\d{3})/g, '$1').normalize('NFC');
const dates = (iso) => { const [y, m, d] = iso.split('-').map(Number), M = MON[(m || 1) - 1]; if (!m) return [`${y}`]; if (!d) return [`${M} ${y}`, `${y}|${m}`, `${y}|0${m}`, M]; const z = (n) => String(n).padStart(2, '0'); return [`${d} ${M} ${y}`, `${M} ${d}, ${y}`, `${M} ${d} ${y}`, `${y}|${m}|${d}`, `${y}|${z(m)}|${z(d)}`, `${y}–${z(m)}–${z(d)}`, `${d} ${M}`, `${M} ${d}`]; };
export const pageOf = (title) => by[title];
export const pageRecord = (j) => ({ title: j.page, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(j.page.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':')}`, rev: j.rev, checked: '2027-01-01' });
export function checkClaim(text, keys, sources, say, date) {
  const src = keys.split(' ').map((k) => by[sources[k]]).filter(Boolean), hay = flat(src.map((j) => `${j.page}\n${j.text ?? ''}\n${j.wikitext ?? ''}`).join('\n')), low = hay.toLowerCase(), plain = low.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let t = flat(String(text));
  if (date && !dates(date).filter((x) => /\d{4}|^[A-Z][a-z]+$/.test(x)).some((x) => hay.includes(x))) say(`date ${date}`, text);
  for (const m of t.matchAll(/\b(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December)( \d{4})?\b/g)) { const d = `${m[1]} ${m[2]}`, z = m[1].padStart(2, '0'), n = MON.indexOf(m[2]) + 1; if (![d, `${m[2]} ${m[1]}`, `|${n}|${m[1]}`, `|${String(n).padStart(2, '0')}|${z}`].some((x) => hay.includes(x))) say(`date ${m[0]}`, text); }
  t = t.replace(/\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)\b/g, ' ');
  for (const m of t.matchAll(/(\d{1,2})–(\d{1,2})(?!\d)/g)) { const box = src.some((j) => { const a = /team1score\s*=\s*(\d+)/.exec(j.wikitext ?? '')?.[1], b = /team2score\s*=\s*(\d+)/.exec(j.wikitext ?? '')?.[1]; return (a === m[1] && b === m[2]) || (a === m[2] && b === m[1]); }); if (!box && !hay.includes(`${m[1]}–${m[2]}`) && !hay.includes(`${m[2]}–${m[1]}`)) say(`score ${m[0]}`, text); }
  t = t.replace(/\d{1,2}–\d{1,2}(?!\d)/g, ' ');
  for (const m of t.matchAll(/\d+(\.\d+)?/g)) if (!new RegExp(`(?<!\\d)${m[0].replace('.', '\\.')}(?!\\d)`).test(hay)) say(`number ${m[0]}`, text);
  for (const m of t.matchAll(/(?<![.!?:] |^|"|^x )\b(\p{Lu}[\p{L}']+)/gu)) { const w = m[1].replace(/'s?$/, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (!plain.includes(w)) say(`name ${m[1]}`, text); }
}
