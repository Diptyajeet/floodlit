// Builds data/{derbies,extremes,world-cups}.json. Every line is checked against its source; each World Cup must have the number of venues its article states.
import fs from 'node:fs';
import { checkClaim, pageOf, pageRecord } from './claims.mjs';
import { cups, derbies, extremes, finalAt, notVenues, onlyVenues } from './stories/atlas.mjs';
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const S = read('data/stadiums.json'), byId = new Map(S.map((s) => [s.id, s])), byQ = new Map(S.map((s) => [s.qid, s])), clubs = new Map(read('data/clubs.json').map((c) => [c.id, c])), { links, places } = read('data/raw/world-cup-links.json');
const where = fs.existsSync('data/raw/atlas-places.json') ? read('data/raw/atlas-places.json') : await (async () => { const { resolvePages } = await import('./wiki.mjs'); const p = await resolvePages(extremes.filter((x) => !x.id).map((x) => x.source)); fs.writeFileSync('data/raw/atlas-places.json', JSON.stringify(p)); return p; })();
const problems = [], pages = {}; let claims = 0;
const use = (t) => { const j = pageOf(t); if (!j) { problems.push(`no page ${t}`); return null; } pages[j.page] = pageRecord(j); return j; };
const claim = (who, text, source, loose = []) => { claims++; if (!use(source)) return; checkClaim(text, 's', { s: source }, (m, x) => { if (!loose.some((l) => `${m} ${x ?? ''}`.includes(l))) problems.push(`${who}: ${m} ${x ?? ''}`.slice(0, 220)); }); };

const D = derbies.map(({ loose, source, ...d }) => { claim(d.id, d.why, source, loose); if (d.at && !byId.has(d.at)) problems.push(`${d.id}: no ground ${d.at}`); for (const c of d.clubs ?? []) if (!clubs.has(c)) problems.push(`${d.id}: no club ${c}`); const g = byId.get(d.at ?? clubs.get(d.clubs?.[0])?.stadiumId); if (!g) problems.push(`${d.id}: no place`); return { ...d, at: g?.id, ground: g?.name, city: g?.city, country: g?.country, lat: g?.lat, lng: g?.lng, names: d.names ?? d.clubs.map((c) => clubs.get(c)?.name), source: pageOf(source)?.page }; });
const E = extremes.map(({ loose, source, ...x }) => { claim(x.name, x.text, source, loose); if (/\d/.test(x.value)) claim(x.name, x.value.replace(/ m$| .*N$/, (m) => m), source, loose); if (x.id && !byId.has(x.id)) problems.push(`${x.name}: no ground ${x.id}`); const p = where[source], s = x.id ? byId.get(x.id) : p?.qid ? byQ.get(p.qid) : null, lat = s?.lat ?? p?.lat, lng = s?.lng ?? p?.lng; if (lat == null) problems.push(`${x.name}: no place`); return { ...x, ...(s ? { id: s.id } : {}), lat, lng, source: pageOf(source)?.page }; });

const box = (w, k) => (new RegExp(`^\\s*\\|\\s*${k}\\s*=\\s*(.*)$`, 'm').exec(w)?.[1] ?? '').replace(/<ref[^>]*\/>|<ref.*?<\/ref>|<!--.*?-->/g, '').trim();
const plain = (s) => s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<br ?\/?>/g, ' ').replace(/\{\{.*?\}\}/g, '').replace(/\s+/g, ' ').trim();
const ground = /stad|st[aá]dio|estadi|arena|campo|park|field|bowl|parc|dome|ground|nou|ullevi|vallen|lane|old t|amalf|bernab|siro|romareda|bala[ií]dos|olympia \(h|vall|hardturm|parken|place|silver|madeir|idr|molin|mineir|castel/i;
// The 2026 article counts its goals with a template, so the sentence in its text is used.
const played = (art, w) => { const m = /There were (\d+) goals scored in (\d+) matches/.exec(art.text); return { matches: +box(w, 'matches') || +m?.[2] || null, goals: +box(w, 'goals') || +m?.[1] || null }; };
const C = [];
for (const [y, list] of Object.entries(links)) {
  const art = use(`${y} FIFA World Cup`), w = art.wikitext, want = Number(/\d+/.exec(box(w, 'venues'))?.[0]), seen = new Map();
  for (const t of list) { const p = places[t]; if (!p?.qid || !ground.test(t) || (notVenues[y] ?? []).includes(t) || (onlyVenues[y] && !onlyVenues[y].includes(t)) || /FIFA World Cup|requirement|categor|Cup Final/i.test(t)) continue; const s = byQ.get(p.qid); const lat = s?.lat ?? p.lat, lng = s?.lng ?? p.lng; if (lat == null) { problems.push(`${y}: ${t} has no place`); continue; } if (!seen.has(p.qid)) seen.set(p.qid, { ...(t.includes(finalAt[y]) ? { final: true } : {}), name: t.replace(/ \([^)]*\)$/, ''), ...(s ? { id: s.id, city: s.city } : {}), lat: +lat.toFixed(4), lng: +lng.toFixed(4) }); }
  const f = y === '1950' ? null : use(`${y} FIFA World Cup final`), fw = f?.wikitext ?? '', a = plain(box(fw, 'team1')), b = plain(box(fw, 'team2'));
  if (cups[y]) claim(y, cups[y], `${y} FIFA World Cup`); else problems.push(`${y}: no line`);
  C.push({ year: +y, hosts: { 2002: 'Korea Republic and Japan', 2026: 'United States, Canada and Mexico' }[y] ?? plain(box(w, 'host_country')), teams: +box(w, 'num_teams'), ...played(art, w), venueCount: want, venues: [...seen.values()], final: f ? { a, b, score: [+box(fw, 'team1score'), +box(fw, 'team2score')], details: /^\|/.test(box(fw, 'details')) ? '' : plain(box(fw, 'details')), ground: plain(box(fw, 'stadium')), city: plain(box(fw, 'city')), crowd: plain(box(fw, 'attendance')) } : null, line: cups[y], source: art.page });
  if ([...seen.values()].filter((v) => v.final).length !== 1) problems.push(`${y}: no single ground for the final`);
  if (seen.size !== want) problems.push(`${y}: ${seen.size} venues, the article says ${want}: ${[...seen.values()].map((v) => v.name).join('; ')}`);
}
if (!process.argv.includes('--dry')) { fs.writeFileSync('data/derbies.json', JSON.stringify(D, null, 1)); fs.writeFileSync('data/extremes.json', JSON.stringify(E, null, 1)); fs.writeFileSync('data/world-cups.json', JSON.stringify(C)); fs.writeFileSync('data/atlas-sources.json', JSON.stringify(pages, null, 1)); }
console.log(`${D.length} derbies, ${E.length} extremes, ${C.length} World Cups, ${claims} claims, ${problems.length} to look at`); for (const p of problems) console.log(' -', p);
if (process.argv.includes('--finals')) for (const c of C) console.log(c.year, JSON.stringify(c.final));
process.exitCode = problems.length ? 1 : 0;
