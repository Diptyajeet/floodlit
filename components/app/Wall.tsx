'use client';
import { useEffect, useRef, useState } from 'react';
import type { Globe } from '@/components/globe/engine';
import type { Group } from '@/lib/display';
import { clock, dayKey, shortDate } from '@/lib/football/time';
import type { Match } from '@/lib/football/types';
const STAY = 16_000;
/** For a spare monitor: visits the grounds with football, one after the other. Any key, click or touch ends it. */
export function Wall({ globe, groups, at, tz, replay, next, onLeave }: { globe: Globe; groups: Group[]; at: number; tz: string; replay: boolean; next: Match | null; onLeave(): void }) {
  const [n, setN] = useState(0), [tip, setTip] = useState(true), box = useRef<HTMLDivElement>(null), leave = useRef(onLeave); leave.current = onLeave;
  const on = groups.filter((g) => ['live', 'half-time', 'in-progress'].includes(g.view.state)), later = groups.filter((g) => ['warming', 'today'].includes(g.view.state)).sort((a, b) => (a.matches[0]!.kickoff ?? '~').localeCompare(b.matches[0]!.kickoff ?? '~')), tour = on.length ? on : later.length ? later : groups, g = tour.length ? tour[n % tour.length]! : null;
  useEffect(() => {
    const root = document.documentElement; let full = false, lock: { release(): Promise<void> } | null = null, dead = false; const born = performance.now();
    void root.requestFullscreen?.().then(() => { full = true; }).catch(() => undefined);
    const stay = () => { if (!document.hidden) void (navigator as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').then((l) => { if (dead) void l.release(); else lock = l; }).catch(() => undefined); }; stay();
    const end = () => { if (performance.now() - born > 400) leave.current(); }, fs = () => { if (full && !document.fullscreenElement) leave.current(); };
    window.addEventListener('keydown', end); window.addEventListener('pointerdown', end); document.addEventListener('fullscreenchange', fs); document.addEventListener('visibilitychange', stay); box.current?.focus();
    const t = setInterval(() => setN((x) => x + 1), STAY), h = setTimeout(() => setTip(false), 5000);
    return () => { dead = true; clearInterval(t); clearTimeout(h); window.removeEventListener('keydown', end); window.removeEventListener('pointerdown', end); document.removeEventListener('fullscreenchange', fs); document.removeEventListener('visibilitychange', stay); void lock?.release(); if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); };
  }, []);
  const v = g?.matches[0]?.venue, key = g?.key; useEffect(() => { if (v) globe.flyTo(v.lat, v.lng, 3.6); else globe.setSpin(true); }, [globe, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = g ? (g.view.match ?? g.matches[0]!) : null;
  return <div className="wall" ref={box} tabIndex={-1} role="region" aria-label="Wall mode. Press any key to leave.">
    <p className="wall-clock">{replay ? <span>Replay, 19 September 2026</span> : null}{clock(at, tz)}</p>
    {m && g ? <div className="wall-match" key={g.key}><p><b>{m.home.name}</b>{g.view.score && g.view.sides ? <i>{g.view.sides.home}</i> : null}</p><p><b>{m.away.name}</b>{g.view.score && g.view.sides ? <i>{g.view.sides.away}</i> : null}</p><small>{g.view.label}</small><small>{m.venue.name}, {m.venue.city}</small></div>
      : <div className="wall-match"><p><b>No football in our leagues today</b></p>{next ? <small>Next: {next.home.name} against {next.away.name}, {shortDate(next.kickoff ? dayKey(next.kickoff, tz) : next.date)}</small> : null}</div>}
    <p className="wall-tip" data-off={!tip || undefined}>Press any key or touch the screen to leave</p></div>;
}
