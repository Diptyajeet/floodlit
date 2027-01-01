// Builds every data file the site reads: stadium tiers, clubs, fixtures, search index and grid cells.
import fs from 'node:fs';
import tzlookup from 'tz-lookup';
import { LEAGUES } from './leagues.mjs';
import { parseFootballTxt } from './football-txt.mjs';
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const qid = (v) => v.value.split('/').pop();
const point = (v) => { const m = /Point\((-?[\d.]+) (-?[\d.]+)\)/.exec(v?.value ?? ''); return m ? [Number(m[1]), Number(m[2])] : null; };
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/æ/g, 'ae');
const slug = (s) => fold(s).replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const km = (a, b) => { const R = Math.PI / 180; const h = Math.sin(((b[1] - a[1]) * R) / 2) ** 2 + Math.cos(a[1] * R) * Math.cos(b[1] * R) * Math.sin(((b[0] - a[0]) * R) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };

/* ---------- reference geography ---------- */
const cities = fs.readFileSync('data/raw/geo/cities15000.txt', 'utf8').split('\n').map((l) => l.split('\t')).filter((c) => c.length > 14 && !['PPLX', 'PPLH', 'PPLQ', 'PPLW'].includes(c[7])).map((c) => ({ name: c[1], at: [Number(c[5]), Number(c[4])], cc: c[8], pop: Number(c[14]) || 15000 }));
const cityGrid = new Map(); for (const c of cities) { const k = `${Math.floor(c.at[0])},${Math.floor(c.at[1])}`; (cityGrid.get(k) ?? cityGrid.set(k, []).get(k)).push(c); }
function cityOf(p, cc) {
  let best = null, score = Infinity;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const c of cityGrid.get(`${Math.floor(p[0]) + dx},${Math.floor(p[1]) + dy}`) ?? []) {
    if (cc && c.cc !== cc) continue; const d = km(p, c.at); if (d > 45) continue;
    const s = (d + 0.3) / Math.sqrt(c.pop / 1e5); if (s < score) { score = s; best = c; }
  }
  return best && (km(p, best.at) < 12 + 6 * Math.sqrt(best.pop / 1e6)) ? best.name : null;
}
const inRing = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const box = (r) => { let a = 180, b = 90, c = -180, d = -90; for (const [x, y] of r) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
const prep = (fs_, tag) => fs_.flatMap((f) => polys(f.geometry).map((rings) => ({ rings, b: box(rings[0]), tag: tag?.(f) })));
const within = (p, q) => p[0] >= q.b[0] && p[0] <= q.b[2] && p[1] >= q.b[1] && p[1] <= q.b[3] && inRing(p, q.rings[0]) && !q.rings.slice(1).some((r) => inRing(p, r));
const land = prep(read('data/raw/geo/land.json').features);
const uk = prep(read('data/raw/geo/units.json').features.filter((f) => f.properties.ADM0_A3 === 'GBR'), (f) => f.properties.NAME_EN ?? f.properties.NAME);
/** On land, or within about 1.5 km of it: harbours and reclaimed ground are missing from the coastline file. */
function onLand(p) { if (land.some((q) => within(p, q))) return true; for (const d of [0.7, 1.5]) for (let a = 0; a < 8; a++) { const q = [p[0] + (d / 111 / Math.cos((p[1] * Math.PI) / 180)) * Math.cos((a * Math.PI) / 4), p[1] + (d / 111) * Math.sin((a * Math.PI) / 4)]; if (land.some((x) => within(q, x))) return true; } return false; }
const COUNTRY = { Turkey: 'Türkiye', "People's Republic of China": 'China', 'Kingdom of the Netherlands': 'Netherlands', 'United States of America': 'United States', 'Czech Republic': 'Czechia', 'Republic of Ireland': 'Republic of Ireland', Ireland: 'Republic of Ireland', 'The Bahamas': 'Bahamas', 'The Gambia': 'Gambia', 'South Korea': 'Korea Republic', 'North Korea': 'Korea DPR', Iran: 'IR Iran', 'Ivory Coast': "Côte d'Ivoire", Taiwan: 'Chinese Taipei', 'State of Palestine': 'Palestine', 'Democratic Republic of the Congo': 'DR Congo', 'Republic of the Congo': 'Congo' };
const HISTORIC = /Soviet|Yugoslav|German Reich|German Democratic|Czechoslovak|Ottoman|Austria-Hungary|Russian Empire|Nazi|Weimar/i;
function ukNation(p) { const hit = uk.find((q) => within(p, q)); if (hit) return hit.tag; let b = null, d = 1e9; for (const q of uk) for (const v of q.rings[0]) { const k = km(p, v); if (k < d) { d = k; b = q.tag; } } return b; }

/* ---------- gather stadium records ---------- */
const GO = read('pipeline/ground-overrides.json');
const H = read('data/raw/build/homes.json'), clubsQ = read('data/raw/build/club-qids.json'), fixes = read('pipeline/club-fixes.json');
const S = new Map();
const add = (r, main) => {
  const id = qid(r.s), at = point(r.coord); if (!at) return null;
  const s = S.get(id) ?? { qid: id, name: r.sLabel.value, at, cc: null, countries: new Set(), caps: [], open: null, clubs: new Map(), typed: false, web: null, surface: null };
  if (r.cap) s.caps.push({ v: Number(r.cap.value), d: r.capDate?.value?.slice(0, 10) ?? null, p: r.capRank?.value.endsWith('PreferredRank') ?? false });
  if (r.open && !r.open.value.startsWith('http')) { const y = r.open.value.slice(0, 4); if (/^\d{4}$/.test(y) && (!s.open || y < s.open)) s.open = y; }
  if (r.cc) s.cc ??= r.cc.value; if (r.countryLabel && !HISTORIC.test(r.countryLabel.value)) s.countries.add(r.countryLabel.value);
  if (r.web) s.web ??= r.web.value; if (r.surfaceLabel && !/^Q\d/.test(r.surfaceLabel.value)) s.surface ??= r.surfaceLabel.value;
  if (main) s.main = true; S.set(id, s); return s;
};
for (const r of read('data/raw/wikidata/football-stadiums.json').results.bindings) { const s = add(r); if (s) s.typed = true; }
for (const r of read('data/raw/wikidata/club-grounds.json').results.bindings) {
  const s = add(r); if (!s || r.end) continue;
  const c = qid(r.club), old = s.clubs.get(c) ?? { name: r.clubLabel.value, leagues: new Set() };
  if (r.leagueLabel) old.leagues.add(r.leagueLabel.value); s.clubs.set(c, old);
}
for (const r of H.facts) add(r, true);
for (const s of S.values()) { const w = H.title[s.qid]; if (w?.page) { s.wiki = w.page; s.name = w.page.replace(/\s*\([^)]*\)$/, '').replace(/,\s*(Delhi|Chennai)$/, ''); } if (GO[s.qid]?.name) s.name = GO[s.qid].name; }

/* ---------- clean ---------- */
const flag = new Map(Object.entries(H.flagships).map(([t, x]) => [x.qid, t]));
const homes = new Set(Object.values(H.home).filter(Boolean));
const drop = { unnamed: 0, sea: 0, zero: 0, twin: 0 };
let list = [];
for (const s of S.values()) {
  if (/^Q\d+$/.test(s.name)) { drop.unnamed++; continue; }
  if (Math.abs(s.at[0]) < 0.01 && Math.abs(s.at[1]) < 0.01) { drop.zero++; continue; }
  if (!onLand(s.at)) { drop.sea++; console.log('in the sea:', s.name, s.qid, s.at.join(',')); continue; }
  list.push(s);
}
const rank = (s) => (flag.has(s.qid) ? 1e9 : 0) + (homes.has(s.qid) ? 1e8 : 0) + s.clubs.size * 1e5 + (s.caps[0]?.v ?? 0);
list.sort((a, b) => rank(b) - rank(a) || a.qid.localeCompare(b.qid));
const seen = new Map(); list = list.filter((s) => { const k = `${Math.round(s.at[0] * 50)},${Math.round(s.at[1] * 50)}`; for (const o of seen.get(k) ?? []) if (km(o.at, s.at) < 0.15 && !homes.has(s.qid) && !flag.has(s.qid)) { drop.twin++; return false; } (seen.get(k) ?? seen.set(k, []).get(k)).push(s); return true; });
const capOf = (s) => { if (!s.caps.length) return null; const c = [...s.caps].sort((a, b) => Number(b.p) - Number(a.p) || (b.d ?? '').localeCompare(a.d ?? '') || a.v - b.v)[0]; return c.v > 0 && c.v <= 200000 ? c : null; };
const used = new Set(), byQ = new Map(), out = [];
for (const s of list) {
  const cap = capOf(s), cc = s.cc === 'UK' ? 'GB' : s.cc;
  const names = [...s.countries]; const country = cc === 'GB' ? ukNation(s.at) : COUNTRY[names[0]] ?? names[0] ?? 'Not known';
  const city = GO[s.qid]?.city ?? cityOf(s.at, cc) ?? null;
  let id = (GO[s.qid]?.id ?? slug(s.name)) || s.qid.toLowerCase(); if (used.has(id)) id = `${id}-${slug(city ?? country)}`; if (used.has(id)) id = `${id}-${s.qid.toLowerCase()}`; used.add(id);
  const clubs = [...s.clubs.values()].filter((c) => !/^Q\d+$/.test(c.name));
  const league = clubs.some((c) => c.leagues.size);
  const tier = flag.has(s.qid) ? 'A' : homes.has(s.qid) || (league && (cap?.v ?? 0) >= 7000) || (cap?.v ?? 0) >= 25000 ? 'B' : 'C';
  const rec = { id, qid: s.qid, name: s.name, ...(GO[s.qid]?.aliases ? { aliases: GO[s.qid].aliases } : {}), city, country, lat: Number(s.at[1].toFixed(5)), lng: Number(s.at[0].toFixed(5)), tz: tzlookup(s.at[1], s.at[0]), tier, ...(cap ? { capacity: cap.v, ...(cap.d ? { capacityDate: cap.d } : {}) } : {}), ...(s.open ? { opened: Number(s.open) } : {}), ...(s.surface ? { surface: s.surface } : {}), ...(s.web ? { website: s.web } : {}), ...(s.wiki ? { wiki: s.wiki } : {}), ...(names.length > 1 && cc !== 'GB' ? { otherCountries: names.slice(1).map((n) => COUNTRY[n] ?? n) } : {}), clubs: [] };
  byQ.set(s.qid, rec); out.push([rec, clubs]);
}

/* ---------- clubs and fixtures ---------- */
const hex = {}; for (const r of read('data/raw/wikidata/colours.json').results.bindings) (hex[qid(r.club)] ??= new Set()).add('#' + r.hex.value.toLowerCase());
const shortName = (t) => t.replace(/\s*\([^)]*\)$/, '').replace(/^(A\.?F\.?C\.?|F\.?C\.?|S\.?C\.?|C\.?D\.?|C\.?F\.?|C\.?S\.?|G\.?D\.?|S\.?S\.?C\.?|S\.?S\.?|U\.?S\.?|A\.?C\.?F\.?|CA|RC|RCD|K\.?R\.?C\.?|K\.?V\.?C?\.?|R\.?S\.?C\.?|S\.?V\.?|S\.?K\.?|BSC|KAA|G\.?S\.?|A\.?E\.?|F\.?K\.?|E\.?C\.?|C\.?R\.?|S\.?E\.?) (?=\S{4,})/, '').replace(/ (A\.?F\.?C\.?|F\.?C\.?|S\.?C\.?|C\.?F\.?|S\.?K\.?|F\.?K\.?|J\.?K\.?|K\.?V\.?|K\.?S\.?V\.?|S\.?C\.?P\.?|V\.?V\.?|F\.?R\.?|S\.?A\.?D\.?|E\.?C\.?|A\.?C\.?|N\.?F\.?C\.?|FBPA|SFK|S\.F\.K\.|1909|1913|1907)$/, '').trim();
const KEEP = { Q15789: 'Bayern Munich', Q631: 'Inter Milan', Q1543: 'AC Milan', Q2739: 'Roma', Q7156: 'Barcelona', Q131499: 'Benfica', Q128446: 'Porto', Q75729: 'Sporting CP', Q8682: 'Real Madrid', Q8701: 'Atlético Madrid', Q483020: 'Paris Saint-Germain', Q16243716: 'Bengaluru FC', Q16839398: 'FC Goa', Q24185095: 'Punjab FC', Q16838244: 'Odisha FC', Q17594408: 'Chennaiyin FC', Q1051013: 'Paris FC', Q66816187: 'Sporting Club Delhi', Q60762002: 'Mohun Bagan SG', Q1089889: 'Churchill Brothers', Q19451: 'Bolton Wanderers', Q2609: 'Lazio', Q24904: 'ADO Den Haag', Q19593: 'Celtic', Q131203: 'AEK', Q201584: 'AEK Athens', Q82622: 'AZ' };
const clubs = new Map(), idOfName = new Map();
const CITY = { Q1046440: ['Lisbon', 'Portugal', 38.7253, -9.15], Q1386850: ['Alverca do Ribatejo', 'Portugal', 38.89, -9.04] };
for (const c of [...Object.values(clubsQ), ...Object.entries(fixes).filter(([n]) => ['Bengaluru FC', 'Chennaiyin FC', 'Churchill Brothers FC', 'East Bengal FC', 'FC Goa', 'Kerala Blasters FC', 'Mohun Bagan Super Giant', 'Mumbai City FC', 'NorthEast United FC', 'Odisha FC', 'Punjab FC', 'Sporting Club Delhi', 'Inter Kashi FC'].includes(n)).map(([name, q]) => ({ league: 'isl', name, qid: q }))]) {
  const wp = H.clubPage[c.qid] ?? c.wd ?? c.name; const name = KEEP[c.qid] ?? shortName(wp); let id = slug(name);
  if (clubs.has(id) && clubs.get(id).qid !== c.qid) throw new Error(`Two clubs share the id ${id}`);
  const ground = byQ.get(H.home[c.qid]); const city = CITY[c.qid];
  if (!ground && !city) console.log('no place for', c.name, c.qid, H.home[c.qid]);
  clubs.set(id, { id, qid: c.qid, name, fullName: c.name, league: c.league, stadiumId: ground?.id ?? null, ...(hex[c.qid] ? { colours: [...hex[c.qid]].slice(0, 2) } : {}), ...(city ? { city: { name: city[0], country: city[1], lat: city[2], lng: city[3], tz: tzlookup(city[2], city[3]) } } : {}) });
  if (ground) { ground.clubs.push(name); ground.home = true; }
  idOfName.set(`${c.league}|${c.name}`, id);
}
for (const [rec, wd] of out) if (!rec.home) rec.clubs = wd.sort((a, b) => b.leagues.size - a.leagues.size).slice(0, 3).map((c) => c.name); else rec.clubs = [...new Set(rec.clubs)];
const fixtures = [];
for (const l of LEAGUES) {
  const { matches, unknown, undated } = parseFootballTxt(fs.readFileSync(`data/raw/of/${l.id}.txt`, 'utf8'));
  if (unknown.length) throw new Error(`${l.id}: lines not understood: ${unknown.slice(0, 3).join(' / ')}`);
  if (undated.length) console.log(l.id, undated.length, 'matches without a published date, left out');
  for (const m of matches) {
    const h = idOfName.get(`${l.id}|${m.home}`), a = idOfName.get(`${l.id}|${m.away}`); if (!h || !a) throw new Error(`Unknown club ${l.id} ${m.home} / ${m.away}`);
    fixtures.push([l.id, m.round?.replace(/^(\d+)\. Round$/, 'Round $1').replace(/^(?:Regular Season|1st Phase) - /, 'Round ') ?? '', m.date, m.time ?? '', h, a, m.ft ?? null, m.ht ?? null, m.goals ? m.goals.map((g) => [g.side === 'home' ? 0 : 1, g.m, g.x]) : null, m.postponed ? 'P' : m.cancelled ? 'C' : '']);
  }
}
/* ---------- a name index for clubs we only meet through a provider, such as Champions League entrants ---------- */
const STOP = new Set('fc cf sc ac afc club de the futbol football clube sv ss us cd ud rc sk fk sad esporte'.split(' '));
export const key = (s) => fold(s).replace(/\b(\p{L})\.(?=\p{L}\b)/gu, '$1').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((t) => !STOP.has(t)).sort().join(' ');
const look = {}; for (const [rec, wd] of out) for (const c of wd) if (c.leagues.size && !/women|femin|\bII\b|\bB$|U-?\d\d/i.test(c.name)) { const k = key(c.name); if (k) (look[k] ??= []).push([c.name, rec.id]); }
const lookup = Object.fromEntries(Object.entries(look).filter(([, v]) => new Set(v.map((x) => x[1])).size === 1).map(([k, v]) => [k, v[0]]));

/* ---------- write ---------- */
const recs = out.map(([r]) => { delete r.home; return r; });
fs.mkdirSync('data/fixtures', { recursive: true }); fs.rmSync('public/data/cells', { recursive: true, force: true }); fs.mkdirSync('public/data/cells', { recursive: true });
const lines = (a) => '[\n' + a.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n';
fs.writeFileSync('data/stadiums.json', lines(recs)); fs.writeFileSync('data/clubs.json', lines([...clubs.values()]));
fs.writeFileSync('data/club-lookup.json', JSON.stringify(lookup));
fs.writeFileSync('data/fixtures/openfootball.json', `{"checkedOn":"${fs.statSync('data/raw/of/en1.txt').mtime.toISOString().slice(0, 10)}","matches":${lines(fixtures)}}`);
fs.writeFileSync('public/data/search.json', JSON.stringify(recs.map((r) => [r.id, r.name, r.city ?? '', r.country, r.lat, r.lng, r.tier, r.capacity ?? 0, [...r.clubs, ...(r.aliases ?? [])].join('; ')])));
fs.writeFileSync('public/data/grounds.json', JSON.stringify(recs.filter((r) => r.tier !== 'C').map((r) => [r.id, r.name, r.city ?? '', r.lat, r.lng, r.tier, r.capacity ?? 0])));
const cells = {}; for (const r of recs) if (r.tier === 'C') (cells[`${Math.floor(r.lng / 10) * 10}_${Math.floor(r.lat / 10) * 10}`] ??= []).push([r.id, r.name, r.city ?? '', r.lat, r.lng, r.tier, r.capacity ?? 0]);
for (const [k, v] of Object.entries(cells)) fs.writeFileSync(`public/data/cells/${k}.json`, JSON.stringify(v));
fs.writeFileSync('public/data/cells/index.json', JSON.stringify(Object.keys(cells).sort()));
const n = (t) => recs.filter((r) => r.tier === t).length;
console.log('stadiums', recs.length, 'A', n('A'), 'B', n('B'), 'C', n('C'), 'dropped', JSON.stringify(drop)); console.log('clubs', clubs.size, 'fixtures', fixtures.length, 'lookup', Object.keys(lookup).length, 'cells', Object.keys(cells).length);
console.log([...clubs.values()].map((c) => `${c.name}@${c.stadiumId}`).join('; '));
console.log(recs.filter((r) => r.tier === 'A').map((r) => `${r.id}|${r.name}|${r.city}|${r.country}|${r.capacity}@${r.capacityDate ?? '?'}|${r.opened}|${r.clubs}`).join('\n'));
const spot = new Map(recs.map((r) => [r.id, r]));
fs.writeFileSync('public/data/clubs.json', JSON.stringify(Object.fromEntries([...clubs.values()].map((c) => { const g = c.stadiumId ? spot.get(c.stadiumId) : { ...c.city, id: null, city: c.city.name }; return [c.id, { n: c.name, l: c.league, g: g.id, at: [g.lat, g.lng], city: g.city ?? g.country, ...(c.colours ? { c: c.colours } : {}) }]; }))));
