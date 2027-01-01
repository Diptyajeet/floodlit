'use client';
import { useEffect, useRef, useState } from 'react';
import { sunAltitude } from '@/lib/astro/sun';
import type { Inside, Seat } from './inside3d';
import type { Shape } from './Plan';
const SEATS: [Seat, string][] = [['main', 'Main stand'], ['goal', 'Behind the goal'], ['top', 'Top row'], ['side', 'Pitch side'], ['centre', 'Centre circle']];
export function StepInside({ name, capacity, shape, lat, lng }: { name: string; capacity: number; shape: Shape; lat: number; lng: number }) {
  const dlg = useRef<HTMLDialogElement>(null), box = useRef<HTMLDivElement>(null), on = useRef<Inside | null>(null), drag = useRef<[number, number] | null>(null);
  const [open, setOpen] = useState(false), [seat, setSeat] = useState<Seat>('main'), [night, setNight] = useState(false), [state, setState] = useState<'loading' | 'ready' | 'none'>('loading');
  useEffect(() => {
    if (!open) return; let dead = false; const dark = sunAltitude(new Date(), lat, lng) < -3; setNight(dark); setSeat('main'); setState('loading'); dlg.current?.showModal();
    void import('./inside3d').then(({ buildInside }) => { if (dead || !box.current) return; try { on.current = buildInside(box.current, capacity, shape, { night: dark, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }); setState('ready'); } catch { setState('none'); } }).catch(() => setState('none'));
    return () => { dead = true; on.current?.destroy(); on.current = null; };
  }, [open, capacity, shape, lat, lng]);
  return <><button type="button" className="button" onClick={() => setOpen(true)}>Step inside</button>
    <dialog ref={dlg} className="inside" aria-labelledby="inside-title" onClose={() => setOpen(false)}>{open ? <>
      <header><div><h2 id="inside-title">Inside {name}</h2><p>An illustration shaped from its capacity, tiers, roof and outline. Not a replica.</p></div><button type="button" className="icon" aria-label="Close" onClick={() => dlg.current?.close()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button></header>
      <div className="inside-view" ref={box} tabIndex={0} role="application" aria-label={`View from: ${SEATS.find((s) => s[0] === seat)![1]}. Drag or use the arrow keys to look around.`} data-state={state}
        onPointerDown={(e) => { drag.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { const d = drag.current; if (!d) return; on.current?.look((e.clientX - d[0]) * 0.0032, (e.clientY - d[1]) * 0.0032); drag.current = [e.clientX, e.clientY]; }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
        onKeyDown={(e) => { const k = { ArrowLeft: [0.09, 0], ArrowRight: [-0.09, 0], ArrowUp: [0, 0.06], ArrowDown: [0, -0.06] }[e.key]; if (k) { e.preventDefault(); on.current?.look(k[0]!, k[1]!); } }}>{state === 'ready' ? null : <p role="status">{state === 'none' ? 'This browser cannot draw the 3D view.' : 'Building the stands…'}</p>}</div>
      <div className="inside-tools" role="group" aria-label="Where to stand">{SEATS.map(([s, t]) => <button type="button" key={s} className="ghost" aria-pressed={seat === s} disabled={state !== 'ready'} onClick={() => { setSeat(s); on.current?.view(s); }}>{t}</button>)}<button type="button" className="ghost" aria-pressed={night} disabled={state !== 'ready'} onClick={() => { setNight(!night); on.current?.night(!night); }}>Floodlights</button></div></> : null}</dialog></>;
}
