'use client';
import { useEffect, useRef, useState } from 'react';
import { sunAltitude } from '@/lib/astro/sun';
import type { Inside, Seat } from './inside3d';
import { LookAround } from './LookAround';
import type { GroundMark } from '@/lib/emblem';
import type { Shape } from './Plan';
const SEATS: [Seat, string][] = [['air', 'From the air'], ['main', 'Main stand'], ['goal', 'Behind the goal'], ['top', 'Top row'], ['side', 'Pitch side'], ['centre', 'Centre circle']];
export function StepInside({ name, capacity, shape, colours, mark, lat, lng }: { name: string; capacity: number; shape: Shape; colours?: string[]; mark?: GroundMark; lat: number; lng: number }) {
  const dlg = useRef<HTMLDialogElement>(null), box = useRef<HTMLDivElement>(null), on = useRef<Inside | null>(null);
  const [open, setOpen] = useState(false), [seat, setSeat] = useState<Seat>('main'), [night, setNight] = useState(false), [state, setState] = useState<'loading' | 'ready' | 'none'>('loading');
  useEffect(() => {
    if (!open) return; let dead = false; const dark = sunAltitude(new Date(), lat, lng) < -3; setNight(dark); setSeat('main'); setState('loading'); dlg.current?.showModal();
    // A moment for the window to appear, then the work of building.
    void import('./inside3d').then(({ buildInside }) => new Promise<void>((ok) => setTimeout(ok, 60)).then(async () => { if (dead || !box.current) return; try { const made = await buildInside(box.current, { capacity, shape, ...(colours ? { colours } : {}), ...(mark ? { mark } : {}), night: dark, light: window.innerWidth < 800, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, onLost: () => setState('none') }); if (dead) { made.destroy(); return; } on.current = made; setState('ready'); } catch { if (!dead) setState('none'); } })).catch(() => setState('none'));
    return () => { dead = true; on.current?.destroy(); on.current = null; };
  }, [open, capacity, shape, colours, mark, lat, lng]);
  return <><button type="button" className="button" onClick={() => setOpen(true)}>Step inside</button>
    <dialog ref={dlg} className="inside" aria-labelledby="inside-title" onClose={() => setOpen(false)}>{open ? <>
      <header><div><h2 id="inside-title">Inside {name}</h2><p>An illustration shaped from its capacity, tiers, roof and outline. Not a replica.</p></div><button type="button" className="icon" aria-label="Close" onClick={() => dlg.current?.close()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button></header>
      <LookAround box={box} view={on} className="inside-view" label={`View: ${SEATS.find((s) => s[0] === seat)![1]}. Drag or use the arrow keys to look around.`} state={state} wheel>{state === 'ready' ? null : <p role="status">{state === 'none' ? 'This browser cannot draw the 3D view.' : 'Building the stands…'}</p>}</LookAround>
      <div className="inside-tools" role="group" aria-label="Where to stand">{SEATS.map(([s, t]) => <button type="button" key={s} className="ghost" aria-pressed={seat === s} disabled={state !== 'ready'} onClick={() => { setSeat(s); on.current?.view(s); }}>{t}</button>)}<button type="button" className="ghost" aria-pressed={night} disabled={state !== 'ready'} onClick={() => { setNight(!night); on.current?.night(!night); }}>Floodlights</button></div></> : null}</dialog></>;
}
