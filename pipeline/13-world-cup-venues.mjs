// Finds the coordinates and Wikidata item of every place linked in the "Venues" section of each World Cup article.
import fs from 'node:fs'; import { api, resolvePages } from './wiki.mjs';
const P = JSON.parse(fs.readFileSync('data/raw/pages.json', 'utf8')), links = {};
for (let y = 1930; y <= 2026; y += 4) { const w = P[`${y} FIFA World Cup`]?.wikitext; if (!w) continue; const i = w.search(/\n==\s*(Venues|Host cit|Stadiums|Host venues)/i), sec = w.slice(i + 1); const end = sec.slice(3).search(/\n==[^=]/); links[y] = [...new Set([...sec.slice(0, end < 0 ? 20000 : end + 3).matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)].map((m) => m[1].trim()))].filter((x) => !/^(File|Image|Category):/i.test(x)); }
const places = await resolvePages([...new Set(Object.values(links).flat())]);
// Two English articles carry no coordinates. The Spanish articles on the same grounds do.
const es = { 'Daegu Stadium': 'Estadio de Daegu', 'Estadio Carlos Tartiere (1932)': 'Estadio Carlos Tartiere (1932)' };
const q = await api('es.wikipedia.org', { action: 'query', prop: 'coordinates', titles: Object.values(es).join('|') });
for (const [en, t] of Object.entries(es)) { const c = q.query.pages.find((p) => p.title === t)?.coordinates?.[0]; if (c && places[en]) { places[en].lat = c.lat; places[en].lng = c.lon; } }
fs.writeFileSync('data/raw/world-cup-links.json', JSON.stringify({ links, places }));
