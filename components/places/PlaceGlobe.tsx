'use client';
import { useEffect, useRef, useState } from 'react';
import type { Globe } from '@/components/globe/engine';
import { distanceKm } from '@/lib/geo';
export interface Place { id: string; name: string; lat: number; lng: number; strong?: boolean }
const RAD = Math.PI / 180;
/** The middle of some places and a zoom that shows them all in a box of this size. */
export function frame(ps: readonly Place[], box: number): { lat: number; lng: number; zoom: number } {
  if (!ps.length) return { lat: 20, lng: 10, zoom: 1.1 };
  let x = 0, y = 0, z = 0; for (const p of ps) { x += Math.cos(p.lat * RAD) * Math.cos(p.lng * RAD); y += Math.cos(p.lat * RAD) * Math.sin(p.lng * RAD); z += Math.sin(p.lat * RAD); }
  const mid = { lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lng: Math.atan2(y, x) / RAD }, km = Math.max(ps.length > 1 ? 4 : 160, ...ps.map((p) => distanceKm(mid, p)));
  return { ...mid, zoom: km > 4500 ? Math.max(0.7, Math.log2(box / 148)) : Math.max(0.7, Math.min(11, Math.log2((0.74 * box * 40075 * Math.cos(mid.lat * RAD)) / (512 * 2 * km)))) };
}
/** A small globe beside a list. Everything on it is also in the list, so nothing is lost without WebGL. */
export function PlaceGlobe({ places, chosen, onPick, label, whole }: { places: Place[]; chosen?: string | null; onPick?(id: string): void; label: string; whole?: boolean }) {
  const box = useRef<HTMLDivElement>(null), tag = useRef<HTMLSpanElement>(null), [globe, setGlobe] = useState<Globe | null>(null), [state, setState] = useState<'loading' | 'ready' | 'none'>('loading'), [near, setNear] = useState(false);
  const pick = useRef(onPick); pick.current = onPick; const first = useRef(places);
  useEffect(() => {
    let g: Globe | null = null, dead = false;
    // The list comes first: the globe waits until the page has settled.
    const idle = new Promise<void>((ok) => { if ('requestIdleCallback' in window) requestIdleCallback(() => ok(), { timeout: 1500 }); else setTimeout(ok, 300); });
    void idle.then(() => import('@/components/globe/engine')).then(({ Globe: G, hasWebGL }) => {
      if (dead || !box.current) return; if (!hasWebGL()) return setState('none');
      const f = frame(whole ? [] : first.current, Math.min(box.current.clientWidth, box.current.clientHeight));
      g = new G({ container: box.current, center: [f.lng, f.lat], zoom: f.zoom, plain: true, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, onPick: (id) => { if (id) pick.current?.(id); }, onHover: () => undefined, onMove: (z) => setNear(z > 4), onReady: () => setState('ready'), onStill: () => undefined, onLost: () => setState('none') });
      g.setEven(true); setGlobe(g);
    }).catch(() => setState('none'));
    return () => { dead = true; g?.destroy(); };
  }, [whole]);
  useEffect(() => { globe?.setLights(places.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, state: p.strong ? 'live' : 'in-progress', intensity: p.strong ? 1 : 0.6, size: p.strong ? 10 : 7, minZoom: 0, goal: false, chosen: p.id === chosen }))); }, [globe, places, chosen]);
  const set = places.map((p) => p.id).join(), was = useRef(set);
  useEffect(() => { if (!globe || was.current === set || whole) return; was.current = set; const f = frame(places, Math.min(box.current!.clientWidth, box.current!.clientHeight)); globe.flyTo(f.lat, f.lng, f.zoom); }, [globe, set, places, whole]);
  useEffect(() => {
    if (!globe) return; const p = places.find((x) => x.id === chosen); if (p) { const s = globe.project(p.lat, p.lng), b = box.current!; if (!s.visible || s.x < 40 || s.y < 40 || s.x > b.clientWidth - 40 || s.y > b.clientHeight - 40) globe.flyTo(p.lat, p.lng); }
    const put = () => { const t = tag.current; if (!t) return; if (!p) { t.hidden = true; return; } const s = globe.project(p.lat, p.lng); t.hidden = !s.visible; const w = box.current!.clientWidth, half = t.offsetWidth / 2; t.style.transform = `translate(${Math.round(Math.max(6, Math.min(w - half * 2 - 6, s.x - half)))}px,${Math.round(s.y + 16)}px)`; };
    globe.map.on('render', put); put(); return () => { globe.map.off('render', put); };
  }, [globe, chosen, places]);
  if (state === 'none') return <p className="note">This browser cannot draw the globe. Every place is in the list.</p>;
  return <div className="place-globe"><div className="pg-stage" data-ready={state === 'ready' || undefined}><div ref={box} className="pg-box" role="region" aria-label={label} />
    <span ref={tag} className="pg-tag" aria-hidden="true" hidden>{places.find((p) => p.id === chosen)?.name}</span>
    <div className="zoom"><button type="button" aria-label="Zoom in" onClick={() => globe?.zoomBy(1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" /></svg></button><button type="button" aria-label="Zoom out" onClick={() => globe?.zoomBy(-1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14" /></svg></button></div></div>
    <p className="credit">{near ? <>Map: <a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></> : 'Earth: NASA'}</p></div>;
}
