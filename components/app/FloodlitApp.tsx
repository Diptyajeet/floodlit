'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Globe, Light } from '@/components/globe/engine';
import { Labels } from '@/components/globe/Labels';
import { groupKey, groupMatches, headline, plural } from '@/lib/display';
import { addDays, clock, dayKey, longDate, shortDate, zonedToUtc } from '@/lib/football/time';
import { matchesForDay } from '@/lib/football/stadiumState';
import type { Match } from '@/lib/football/types';
import { distanceKm, greatCircle } from '@/lib/geo';
import { DayBar } from './DayBar';
import { MatchCard, type Ground } from './MatchCard';
import { MatchList } from './MatchList';
import { Search, type Entry } from './Search';
import { CLUB_KEY, useStored } from '@/lib/useStored';
import { crowdLevel, startCrowd, type Crowd } from './crowd';
import { useClock } from './useClock';
import { Wall } from './Wall';
import { useFeed, type Mode } from './useFeed';
import { useClubs } from '@/components/pages/ClubPicker';
import { setAddress } from '@/lib/address';

export interface ClubInfo { n: string; l: string; g: string | null; at: [number, number]; city: string; c?: string[] }
type Small = [id: string, name: string, city: string, lat: number, lng: number, tier: 'A' | 'B' | 'C', capacity: number, country?: string];
const NO_CLUBS: Record<string, ClubInfo> = {};
const REPLAY_START = Date.parse('2026-09-19T11:00:00Z'), REPLAY_END = Date.parse('2026-09-20T01:00:00Z');
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private browsing */ } };

export function FloodlitApp({ lastDay }: { lastDay: string }) {
  const [boot, setBoot] = useState<{ tz: string; mode: Mode; at: number | null; ground: string | null; away: boolean; wall: boolean } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search), at = Date.parse(q.get('at') ?? ''), mode: Mode = q.get('mode') === 'replay' ? 'replay' : 'real';
    setBoot({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', mode, at: Number.isFinite(at) ? at : mode === 'replay' ? REPLAY_START : null, ground: q.get('ground'), away: q.get('trip') === '1', wall: q.get('wall') === '1' });
  }, []);
  return boot ? <Ready {...boot} lastDay={lastDay} /> : <main className="stage" id="main"><h1 className="sr">Football being played around the world today</h1><p className="lead" role="status">Finding today’s matches…</p></main>;
}

function Ready({ tz, mode: firstMode, at: firstAt, ground: firstGround, away, wall: firstWall, lastDay }: { tz: string; mode: Mode; at: number | null; ground: string | null; away: boolean; wall: boolean; lastDay: string }) {
  const [mode, setMode] = useState<Mode>(firstMode);
  const t = useClock(firstAt); const real = t.real || Date.now(), at = t.chosen ?? real;
  const replay = mode === 'replay', day = dayKey(at, replay ? 'UTC' : tz), today = dayKey(real, tz);
  const feed = useFeed(mode, day, real, at);
  const clubs = useClubs() ?? NO_CLUBS, colours = useMemo(() => Object.fromEntries(Object.entries(clubs).flatMap(([k, c]) => (c.c ? [[k, c.c]] : []))) as Record<string, string[]>, [clubs]);
  const [globe, setGlobe] = useState<Globe | null>(null), [glState, setGlState] = useState<'loading' | 'ready' | 'none'>('loading');
  const [chosen, setChosen] = useState<string | null>(null), [extra, setExtra] = useState<Ground | null>(null);
  const [panel, setPanel] = useState<'none' | 'list' | 'options'>('none');
  const [comp, setComp] = useState(''), [onlyLive, setOnlyLive] = useState(false), [equal, setEqual] = useState(false), [even, setEven] = useState(false), [clouds, setClouds] = useState(true), [low, setLow] = useState(false), [arcs, setArcs] = useState(false), [turning, setTurning] = useState(false), [trip, setTrip] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null), small = useRef(new Map<string, Small>());
  const [say, setSay] = useState(''), [wall, setWall] = useState(firstWall), [sound, setSound] = useState(false), [want, setWant] = useState(firstGround), [clubNext, setClubNext] = useState('');
  const [club, , clubRead] = useStored<string | null>(CLUB_KEY, null), plainStart = !firstGround && firstAt === null && firstMode === 'real' && !firstWall;

  useEffect(() => { setEqual(read('floodlit.equal') === '1'); setEven(read('floodlit.even') === '1'); setClouds(read('floodlit.clouds') !== '0'); }, []);

  const ahead = !replay && t.chosen !== null && at > real + 60_000;
  const minuteAt = replay || t.playing ? at : Math.floor(at / 5000) * 5000;
  const dayAll = useMemo(() => (replay ? feed.matches : matchesForDay(feed.matches, day, tz, new Date(minuteAt))), [replay, feed.matches, day, tz, minuteAt]);
  const comps = useMemo(() => [...new Map(dayAll.map((m) => [m.competition.id, m.competition])).values()].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)), [dayAll]);
  const inComp = useMemo(() => (comp && comps.some((c) => c.id === comp) ? dayAll.filter((m) => m.competition.id === comp) : dayAll), [dayAll, comp, comps]);
  const groupsAll = useMemo(() => groupMatches(inComp, new Date(minuteAt), tz, { ahead, equal: equal || !!comp }), [inComp, minuteAt, tz, ahead, equal, comp]);
  const groups = useMemo(() => (onlyLive ? groupsAll.filter((g) => ['live', 'half-time', 'in-progress'].includes(g.view.state)) : groupsAll), [groupsAll, onlyLive]);
  const shown = useMemo(() => groups.flatMap((g) => g.matches), [groups]);
  const counts = useMemo(() => { const c: Record<string, number> = {}; if (!replay) for (const m of feed.matches) { const d = m.kickoff ? dayKey(m.kickoff, tz) : m.date; c[d] = (c[d] ?? 0) + 1; } return c; }, [feed.matches, tz, replay]);

  /* ---------- globe ---------- */
  useEffect(() => {
    let g: Globe | null = null, dead = false;
    void import('@/components/globe/engine').then(({ Globe: G, hasWebGL }) => {
      if (dead || !box.current) return; if (!hasWebGL()) { setGlState('none'); setPanel('list'); return; }
      const wide = window.innerWidth > 800, lng = -new Date().getTimezoneOffset() / 4;
      try {
        g = new G({ container: box.current, center: [Math.max(-170, Math.min(170, lng + 8)), 24], zoom: wide ? Math.min(2.7, Math.log2(Math.min(window.innerWidth, window.innerHeight) / 175)) : Math.max(1, 1.25 + Math.log2(Math.min(window.innerWidth, window.innerHeight - 330) / 375)), reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
          onPick: (id) => pickRef.current(id), onHover: () => undefined, onMove: (z, c) => moveRef.current(z, c), onReady: () => { setGlState('ready'); }, onStill: () => setTurning(false), onLost: () => { setGlState('none'); setPanel('list'); } });
        setGlobe(g); (window as unknown as { __globe?: Globe }).__globe = g;
      } catch { setGlState('none'); setPanel('list'); }
    }).catch(() => { setGlState('none'); setPanel('list'); });
    return () => { dead = true; g?.destroy(); };
  }, []);

  useEffect(() => { globe?.setTime(new Date(at)); }, [globe, Math.floor(at / (t.playing ? 20_000 : 60_000))]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { globe?.setEven(even); }, [globe, even]);
  useEffect(() => { globe?.setClouds(clouds); }, [globe, clouds]);
  const lights = useMemo<Light[]>(() => {
    const l = groups.map((g) => { const v = g.matches[0]!.venue; return { id: g.key, lat: v.lat, lng: v.lng, state: g.view.state, intensity: g.view.intensity, size: g.size, minZoom: g.minZoom, goal: g.view.goalFlash, chosen: g.key === chosen }; });
    if (extra && !groups.some((g) => g.key === extra.id)) l.push({ id: extra.id ?? '', lat: extra.lat, lng: extra.lng, state: 'dark', intensity: 0, size: 8, minZoom: 0, goal: false, chosen: true });
    return l;
  }, [groups, chosen, extra]);
  useEffect(() => { globe?.setLights(lights); }, [globe, lights]);

  // Dark grounds: flagships from far away, top divisions closer, everything else only at close zoom.
  const loadedCells = useRef(new Set<string>()), cellIndex = useRef<Set<string> | null>(null), [darkVersion, bumpDark] = useState(0);
  useEffect(() => { if (glState !== 'ready') return; void fetch('/data/grounds.json').then((r) => r.json()).then((a: Small[]) => { for (const s of a) small.current.set(s[0], s); bumpDark((n) => n + 1); }).catch(() => undefined); void fetch('/data/cells/index.json').then((r) => r.json()).then((a: string[]) => { cellIndex.current = new Set(a); }).catch(() => undefined); }, [glState]);
  useEffect(() => { if (!globe) return; const busy = new Set(groups.map((g) => g.key)); globe.setDark([...small.current.values()].filter((s) => !busy.has(s[0]) && s[0] !== extra?.id).map((s) => ({ id: s[0], lat: s[3], lng: s[4], state: 'dark', intensity: 0, size: s[5] === 'A' ? 4.2 : s[5] === 'B' ? 3.4 : 2.8, minZoom: s[5] === 'A' ? 0.5 : s[5] === 'B' ? 5 : 7.6, goal: false }))); }, [globe, groups, darkVersion, extra]);
  const moveRef = useRef<(z: number, c: { lat: number; lng: number }) => void>(() => undefined);
  moveRef.current = (z, c) => {
    if (z < 7.2 || !cellIndex.current) return;
    for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) { const k = `${Math.floor((c.lng + dx) / 10) * 10}_${Math.floor((c.lat + dy) / 10) * 10}`; if (!cellIndex.current.has(k) || loadedCells.current.has(k)) continue; loadedCells.current.add(k); void fetch(`/data/cells/${k}.json`).then((r) => r.json()).then((a: Small[]) => { for (const s of a) small.current.set(s[0], s); bumpDark((n) => n + 1); }).catch(() => loadedCells.current.delete(k)); }
  };

  /* ---------- choosing ---------- */
  const open = useCallback((key: string | null, fly = false) => {
    setTrip(null); setLow(false); setChosen(key); globe?.pad(!!key); if (!key) { setExtra(null); return; }
    const g = groupsRef.current.find((x) => x.key === key), s = small.current.get(key); if (!g && s) setExtra({ id: s[0], name: s[1], city: s[2], lat: s[3], lng: s[4], ...(s[6] ? { capacity: s[6] } : {}), ...(s[7] ? { country: s[7] } : {}) }); else setExtra(null);
    if (window.innerWidth < 900) setPanel('none');
    const p = g?.matches[0]?.venue ?? (s ? { lat: s[3], lng: s[4] } : null); if (p && globe) { globe.setSpin(false); if (fly) globe.flyTo(p.lat, p.lng, Math.max(globe.map.getZoom(), 4.2)); }
  }, [globe]);
  const groupsRef = useRef(groups); groupsRef.current = groups;
  const pickRef = useRef<(id: string | null) => void>(() => undefined); pickRef.current = (id) => open(id);
  const pickEntry = useCallback((e: Entry) => { small.current.set(e[0], [e[0], e[1], e[2] || e[3], e[4], e[5], e[6], e[7], e[3]]); setComp(''); setOnlyLive(false); open(e[0], true); }, [open]);
  // Down to the streets around a ground, and back up again.
  const fall = (p: Ground) => { if (!globe) return; setTrip(null); if (low) globe.flyTo(p.lat, p.lng, 4.6); else globe.descend(p.lat, p.lng); setLow(!low); };
  const last = useRef('');
  const surprise = () => { const all = [...small.current.values()].filter((s) => s[5] === 'A' && s[0] !== last.current), s = all[Math.floor(Math.random() * all.length)]; if (!s) return; last.current = s[0]; setComp(''); setOnlyLive(false); open(s[0], true); };
  // Open on the place where the most is happening, then turn slowly until the visitor takes over.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || glState !== 'ready' || !globe || !feed.loaded || !clubRead) return; opened.current = true; if (club && plainStart) return;
    const top = groups.find((g) => ['live', 'half-time', 'in-progress', 'warming'].includes(g.view.state)) ?? groups[0], v = top?.matches[0]?.venue;
    if (v && !firstGround) globe.arrive(v.lng + 14, Math.max(-25, Math.min(34, v.lat * 0.72)));
    if (!firstGround && read('floodlit.still') !== '1' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { globe.setSpin(true); setTurning(true); }
  }, [glState, globe, feed.loaded, groups, firstGround, club, clubRead, plainStart]);
  // With a club chosen, open on its next match instead.
  const clubDone = useRef(false);
  useEffect(() => {
    if (clubDone.current || !clubRead) return; clubDone.current = true; if (!club || !plainStart) return;
    void fetch(`/api/club/${club}`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((x: { matches: Match[] }) => {
      const m = x.matches.find((y) => y.status !== 'postponed' && (y.kickoff ? Date.parse(y.kickoff) > Date.now() - 150 * 60_000 : y.date >= dayKey(Date.now(), y.venue.tz))); if (!m) return;
      const start = m.kickoff ? Date.parse(m.kickoff) : zonedToUtc(m.date, '12:00', tz).getTime(); if (dayKey(start, tz) !== dayKey(Date.now(), tz)) t.choose(start);
      setClubNext(`Next for your club: ${m.home.name} against ${m.away.name}`); setWant(groupKey(m));
    }).catch(() => undefined);
  }, [club, clubRead, plainStart, tz, t]);
  const did = useRef(false);
  useEffect(() => { if (did.current || !want || (!globe && glState !== 'none') || !feed.loaded) return; if (groups.some((g) => g.key === want) || small.current.has(want)) { did.current = true; open(want, true); } }, [want, glState, globe, feed.loaded, groups, open, darkVersion]);

  const group = groups.find((g) => g.key === chosen), v = group?.matches[0]?.venue;
  const ground: Ground | null = v ? { id: v.stadiumId, name: v.name, city: v.stadiumId ? `${v.city}, ${v.country}` : `${v.city}, ${v.country}`, lat: v.lat, lng: v.lng, tz: v.tz, country: v.country, ...(v.capacity ? { capacity: v.capacity } : {}) } : extra && { ...extra, clubs: Object.values(clubs).filter((c) => c.g && c.g === extra.id).map((c) => ({ name: c.n, ...(c.c ? { colours: c.c } : {}) })) };
  const next = useMemo(() => (chosen && !group ? feed.matches.filter((m) => groupKey(m) === chosen && (m.kickoff ? Date.parse(m.kickoff) > at : m.date > day)).sort((a, b) => (a.kickoff ?? a.date).localeCompare(b.kickoff ?? b.date))[0] ?? null : null), [chosen, group, feed.matches, at, day]);

  /* ---------- away trips ---------- */
  const tripOf = useCallback((m: Match) => { const a = clubs[m.away.id]; if (!a) return null; const from = { lat: a.at[0], lng: a.at[1] }; return { from: a.city, a: from, b: m.venue, km: distanceKm(from, m.venue) }; }, [clubs]);
  useEffect(() => {
    if (!globe || glState !== 'ready') return;
    const ids = trip ? shown.filter((m) => m.id === trip) : arcs ? shown : [];
    globe.setArcs(ids.flatMap((m) => { const x = tripOf(m); return x && x.km > 5 ? [{ points: greatCircle(x.a, x.b), strong: m.id === trip }] : []; }));
  }, [globe, glState, trip, arcs, shown, tripOf]);
  const main = group?.view.match ?? null, tripInfo = main ? tripOf(main) : null;
  const toggleTrip = () => { if (!main || !tripInfo) return; const on = trip !== main.id; setTrip(on ? main.id : null); if (on && globe) { const mid = greatCircle(tripInfo.a, tripInfo.b, 2)[1]!; globe.flyTo(mid.lat, mid.lng, Math.max(1.6, Math.min(6.5, 13.2 - Math.log2(Math.max(30, tripInfo.km))))); } };
  const wantTrip = useRef(away); useEffect(() => { if (wantTrip.current && main && tripInfo && globe) { wantTrip.current = false; toggleTrip(); } });  
  // While a day plays, the Earth turns to where the football is.
  const middle = useMemo(() => { let x = 0, y = 0; for (const g of groups) { const w = { live: 1, 'half-time': 1, 'in-progress': 1, warming: 0.7 }[g.view.state as 'live'] ?? 0; const a = (g.matches[0]!.venue.lng * Math.PI) / 180; x += w * Math.cos(a); y += w * Math.sin(a); } return x || y ? Math.round((Math.atan2(y, x) * 180) / Math.PI) : null; }, [groups]);
  useEffect(() => { globe?.setFollow(t.playing && !chosen && !wall ? middle : null); }, [globe, t.playing, chosen, wall, middle]);

  /* ---------- crowd sound ---------- */
  const crowd = useRef<Crowd | null>(null), groupsNow = useRef(groups); groupsNow.current = groups;
  useEffect(() => { if (!sound) return; const c = startCrowd(); if (!c) { setSound(false); return; } crowd.current = c; (window as unknown as { __crowd?: Crowd }).__crowd = c; return () => { c.stop(); crowd.current = null; }; }, [sound]);
  useEffect(() => { if (!sound || !globe) return; const set = () => { const at = globe.map.getCenter(); crowd.current?.level(crowdLevel(groupsNow.current.filter((g) => ['live', 'in-progress', 'half-time'].includes(g.view.state)).map((g) => ({ km: distanceKm(at, g.matches[0]!.venue), intensity: 0.4 + g.view.intensity * 0.6 })), globe.map.getZoom())); }; set(); const i = setInterval(set, 500); return () => clearInterval(i); }, [sound, globe]);
  const cheering = groups.some((g) => g.view.goalFlash); useEffect(() => { if (cheering) crowd.current?.roar(); }, [cheering]);

  /* ---------- time ---------- */
  const setDay = (d: string) => { setChosen(null); setExtra(null); if (d === today) { t.choose(null); return; } const time = new Date(at); const local = clock24(time, tz); t.choose(zonedToUtc(d, local, tz).getTime()); };
  const play = () => { if (t.playing) { t.stop(); return; } setTrip(null); if (replay) { const from = at >= REPLAY_END - 60_000 ? REPLAY_START : at; t.start(from, REPLAY_END, (60 * (REPLAY_END - from)) / (REPLAY_END - REPLAY_START)); return; } const a = zonedToUtc(day, '00:00', tz).getTime(), b = zonedToUtc(addDays(day, 1), '00:00', tz).getTime() - 60_000; t.start(a, b, 60); };
  const goReplay = () => { setMode('replay'); setChosen(null); setExtra(null); setComp(''); setOnlyLive(false); t.choose(Date.parse('2026-09-19T14:20:00Z')); setPanel('none'); };
  const goNow = () => { setMode('real'); setChosen(null); setExtra(null); t.choose(null); };
  useEffect(() => { const q = new URLSearchParams(); if (replay) q.set('mode', 'replay'); if (wall) q.set('wall', '1'); if (t.chosen !== null && !t.playing) q.set('at', new Date(t.chosen).toISOString().slice(0, 16) + 'Z'); if (chosen && !chosen.startsWith('city:')) q.set('ground', chosen); if (!t.playing) setAddress(q.size ? `?${q}` : location.pathname); }, [replay, t.chosen, t.playing, chosen, wall]);

  /* ---------- spoken score changes ---------- */
  const before = useRef(new Map<string, string>());
  useEffect(() => { if (t.playing) return; const words: string[] = []; for (const g of groupsAll) for (const m of g.matches) { const s = m.score ? `${m.score.home}–${m.score.away}` : ''; const old = before.current.get(m.id); if (old !== undefined && s && old !== s && g.view.state === 'live') words.push(`${m.home.name} ${m.score!.home}, ${m.away.name} ${m.score!.away}`); before.current.set(m.id, s); } if (words.length) setSay(words.slice(0, 3).join('. ')); }, [groupsAll, t.playing]);

  const isNow = t.chosen === null, count = inComp.length, openTimes = groups.filter((g) => g.view.state === 'time-tbc').length;
  const head = !feed.loaded ? (feed.failed ? 'Matches could not load' : 'Finding today’s matches…') : replay ? `${plural(groupsAll.filter((g) => ['live', 'half-time'].includes(g.view.state)).length, 'match', 'matches')} in play` : headline(groupsAll, count, { today: day === today, ahead, dayLabel: shortDate(day) });
  const soon = useMemo(() => { if (count || replay) return null; return feed.matches.filter((m) => (m.kickoff ? Date.parse(m.kickoff) > at : m.date > day)).sort((a, b) => (a.kickoff ?? a.date).localeCompare(b.kickoff ?? b.date))[0] ?? null; }, [count, replay, feed.matches, at, day]);
  const sub = feed.failed && !feed.loaded ? 'The connection failed. Trying again by itself.' : replay ? `${longDate(dayKey(at, tz))}, ${clock(at, tz)}` : soon ? `Next: ${soon.home.name} against ${soon.away.name}, ${shortDate(soon.kickoff ? dayKey(soon.kickoff, tz) : soon.date)}` : openTimes && feed.loaded ? `${openTimes} without a confirmed time` : ahead || !isNow ? `${shortDate(day)}, ${clock(at, tz)}` : '';
  const warn = !replay && feed.meta && feed.meta.provider !== 'none' && feed.meta.state !== 'ok' ? { 'bad-key': 'The score service refused our key. Fixtures still work.', 'rate-limited': 'The score service asked us to slow down. Scores may be older.', down: 'The score service is not answering. Showing the last known facts.', ok: '', 'no-key': '' }[feed.meta.state] : '';

  return (
    <main className="stage" id="main" data-wall={wall || undefined} data-panel={panel} data-card={ground ? '' : undefined} data-gl={glState}>
      <div className="globe" ref={box} role="region" aria-label="Globe of stadiums. Every match is also in the match list." />
      <Labels colours={colours} globe={glState === 'ready' ? globe : null} groups={groups} chosen={chosen} onPick={(k) => open(k)} />
      <div className="lead">
        {replay ? <p className="tag">Replay</p> : ahead ? <p className="tag">Looking ahead</p> : null}
        <h1>{head}</h1>{sub ? <p>{sub}</p> : null}{clubNext && !isNow ? <p>{clubNext}</p> : null}{warn ? <p className="warn" role="status">{warn}</p> : null}
        {glState === 'none' ? <p className="warn">This browser cannot draw the globe. Everything is in the list.</p> : null}
        <div className="tools">
          <button type="button" aria-expanded={panel === 'list'} onClick={() => setPanel(panel === 'list' ? 'none' : 'list')}>Match list</button>
          <button type="button" aria-expanded={panel === 'options'} onClick={() => setPanel(panel === 'options' ? 'none' : 'options')}>Filters{comp || onlyLive ? ' on' : ''}</button>
          <button type="button" onClick={replay ? goNow : goReplay}>{replay ? 'Leave replay' : 'Watch a replay'}</button>
          {glState === 'ready' ? <button type="button" onClick={surprise}>Surprise me</button> : null}
        </div>
      </div>
      <Search onPick={pickEntry} />
      {panel === 'options' ? <section className="panel options" aria-label="Filters and view">
        <label>Competition<select value={comp} onChange={(e) => { setComp(e.target.value); setChosen(null); }}><option value="">All competitions</option>{comps.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.country}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={onlyLive} onChange={(e) => setOnlyLive(e.target.checked)} /><span>Only matches being played</span></label>
        <label className="check"><input type="checkbox" checked={equal} onChange={(e) => { setEqual(e.target.checked); save('floodlit.equal', e.target.checked ? '1' : '0'); }} /><span>Treat all matches equally<small>Same size, all visible from space</small></span></label>
        <label className="check"><input type="checkbox" checked={arcs} onChange={(e) => setArcs(e.target.checked)} /><span>Show away trips<small>From the away club’s home to the ground</small></span></label>
        <label className="check"><input type="checkbox" checked={even} onChange={(e) => { setEven(e.target.checked); save('floodlit.even', e.target.checked ? '1' : '0'); }} /><span>Even light<small>No night side, easier to read</small></span></label>
        {glState === 'ready' ? <label className="check"><input type="checkbox" checked={turning} onChange={(e) => { setTurning(e.target.checked); globe?.setSpin(e.target.checked); save('floodlit.still', e.target.checked ? '0' : '1'); }} /><span>Turn the Earth slowly</span></label> : null}
        {glState === 'ready' ? <label className="check"><input type="checkbox" checked={clouds} onChange={(e) => { setClouds(e.target.checked); save('floodlit.clouds', e.target.checked ? '1' : '0'); }} /><span>Clouds<small>A NASA picture of 19 September 2026, not today’s weather</small></span></label> : null}
        {glState === 'ready' ? <label className="check"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /><span>Crowd sound<small>Made by your browser. Louder near matches in play</small></span></label> : null}
        {glState === 'ready' ? <button type="button" className="ghost" onClick={() => { setPanel('none'); open(null); setWall(true); }}>Wall mode<small>Full screen, no controls</small></button> : null}
      </section> : null}
      {glState === 'ready' ? <div className="zoom"><button type="button" aria-label="Zoom in" onClick={() => globe?.zoomBy(1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" /></svg></button><button type="button" aria-label="Zoom out" onClick={() => globe?.zoomBy(-1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14" /></svg></button></div> : null}
      {panel === 'list' ? <section className="panel listing" aria-label="Match list"><header><h2>{replay ? 'Recorded matches' : longDate(day)}</h2><button type="button" className="icon" onClick={() => setPanel('none')} aria-label="Close the list"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button></header>
        {shown.length ? <MatchList matches={shown} at={minuteAt} tz={tz} ahead={ahead} onPick={(m) => open(groupKey(m), true)} /> : <p className="note">{!feed.loaded ? (feed.failed ? 'Matches could not load. Trying again by itself.' : 'Loading…') : onlyLive ? 'Nothing is being played right now.' : 'No matches in our leagues on this day.'}</p>}</section> : null}
      {ground ? <MatchCard ground={ground} matches={group?.matches ?? []} next={next} at={minuteAt} now={real} tz={tz} ahead={ahead} meta={feed.meta} replay={replay} colours={colours} trip={tripInfo && main && tripInfo.km > 5 ? { km: tripInfo.km, from: tripInfo.from, shown: trip === main.id } : null} onTrip={toggleTrip} fall={glState === 'ready' && v?.basis !== 'city' ? { low, go: () => fall(ground) } : null} onClose={() => open(null)} /> : null}
      <div className="bottom"><DayBar day={replay ? '2026-09-19' : day} today={today} counts={counts} at={at} tz={tz} {...(replay ? { span: [REPLAY_START, REPLAY_END] as [number, number] } : {})} isNow={isNow} playing={t.playing} replay={replay} lastDay={lastDay} onDay={setDay} onTime={(x) => t.choose(x)} onNow={goNow} onPlay={play} />
      <p className="credit"><span>Earth: NASA.</span> <span>Map: <a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></span></p></div>
      {wall && globe && glState === 'ready' ? <Wall globe={globe} groups={groups} at={minuteAt} tz={tz} replay={replay} next={soon} onLeave={() => setWall(false)} /> : null}
      <p className="sr" aria-live="polite">{say}</p>
    </main>);
}
const clock24 = (d: Date, tz: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
