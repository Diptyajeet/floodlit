'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sunAltitude } from '@/lib/astro/sun';
import type { Inside } from './inside3d';
import { LookAround } from './LookAround';
import type { GroundMark } from '@/lib/emblem';
import type { Shape } from './Plan';
/** The plan drawing, replaced by a 3D model that can be turned. Phones and data savers ask for it with a button, so that the page stays quick. */
export function Model({ name, capacity, shape, colours, mark, lat, lng, children }: { name: string; capacity: number; shape: Shape; colours?: string[]; mark?: GroundMark; lat: number; lng: number; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), on = useRef<Inside | null>(null), [go, setGo] = useState(false), [ask, setAsk] = useState(false), [state, setState] = useState<'plan' | 'loading' | 'ready' | 'none'>('plan'), [night, setNight] = useState(false);
  useEffect(() => {
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; if (window.innerWidth < 900 || saver) { setAsk(true); return; }
    const io = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) return; io.disconnect(); if ('requestIdleCallback' in window) requestIdleCallback(() => setGo(true), { timeout: 2500 }); else setTimeout(() => setGo(true), 600); }); io.observe(frame.current!); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!go) return; let dead = false; setState('loading'); setAsk(false); const dark = sunAltitude(new Date(), lat, lng) < -3; setNight(dark);
    void import('./inside3d').then(async ({ buildInside }) => { if (dead || !box.current) return; const made = await buildInside(box.current, { capacity, shape, ...(colours ? { colours } : {}), ...(mark ? { mark } : {}), night: dark, light: window.innerWidth < 900, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, start: 'air', sweep: true, onLost: () => setState('none') }); if (dead) { made.destroy(); return; } on.current = made; setState('ready'); }).catch(() => { if (!dead) setState('none'); });
    return () => { dead = true; on.current?.destroy(); on.current = null; };
  }, [go, capacity, shape, colours, mark, lat, lng]);
  return <div className="model" ref={frame} data-state={state}>{children}
    <LookAround box={box} view={on} className="model-view" label={`3D model of ${name}. Drag or use the arrow keys to turn it.`} state={state} />
    {ask ? <button type="button" className="model-ask" onClick={() => setGo(true)}>See it in 3D</button> : null}{state === 'loading' ? <p className="model-note" role="status">Building the stands…</p> : null}{state === 'none' ? <p className="model-note">This browser cannot draw the 3D model.</p> : null}
    {state === 'ready' ? <button type="button" className="model-ask" aria-pressed={night} onClick={() => { setNight(!night); on.current?.night(!night); }}>{night ? 'Show by day' : 'Show by night'}</button> : null}</div>;
}
