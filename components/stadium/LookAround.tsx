'use client';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import type { Inside } from './inside3d';
/** The frame around a 3D view: drag, arrow keys, and the wheel where the page does not need it. */
export function LookAround({ box, view, label, state, className, wheel, children }: { box: RefObject<HTMLDivElement | null>; view: RefObject<Inside | null>; label: string; state: string; className: string; wheel?: boolean; children?: ReactNode }) {
  const drag = useRef<[number, number] | null>(null);
  useEffect(() => { const b = box.current; if (!b || !wheel) return; const f = (e: WheelEvent) => { e.preventDefault(); view.current?.zoom(Math.exp(e.deltaY * 0.0012)); }; b.addEventListener('wheel', f, { passive: false }); return () => b.removeEventListener('wheel', f); }, [box, view, wheel]);
  return <div className={className} ref={box} tabIndex={state === 'ready' ? 0 : -1} role="application" aria-label={label} data-state={state}
    onPointerDown={(e) => { drag.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { const d = drag.current; if (!d) return; view.current?.look((e.clientX - d[0]) * 0.0042, (e.clientY - d[1]) * 0.0036); drag.current = [e.clientX, e.clientY]; }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
    onKeyDown={(e) => { const k = { ArrowLeft: [0.13, 0], ArrowRight: [-0.13, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { e.preventDefault(); view.current?.look(k[0]!, k[1]!); } else if (e.key === '+' || e.key === '=') view.current?.zoom(0.85); else if (e.key === '-') view.current?.zoom(1.18); }}>{children}</div>;
}
