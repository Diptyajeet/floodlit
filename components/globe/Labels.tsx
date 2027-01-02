'use client';
import { useEffect, useRef } from 'react';
import type { Group } from '@/lib/display';
import type { Globe } from './engine';
import { Badge } from '@/components/ui/Emblem';
/** Names and scores beside the most important lit grounds. Positions are written straight to the page for smoothness. */
export function Labels({ colours, globe, groups, chosen, onPick }: { colours: Record<string, string[]>; globe: Globe | null; groups: Group[]; chosen: string | null; onPick(key: string): void }) {
  const root = useRef<HTMLDivElement>(null);
  // Matches in play come first, then the biggest of the day.
  const rank = (g: Group) => (['live', 'half-time'].includes(g.view.state) ? 200 : g.view.state === 'in-progress' || g.view.state === 'warming' ? 100 : 0) + g.total;
  const list = [...groups].sort((a, b) => rank(b) - rank(a)).slice(0, 40), data = useRef(list); data.current = list;
  const pick = useRef(chosen); pick.current = chosen;
  useEffect(() => {
    if (!globe) return;
    const size = new Map<string, [number, number]>();
    const place = () => {
      const r = root.current; if (!r) return; const z = globe.map.getZoom(), taken: [number, number, number, number][] = [], room = r.clientWidth < 700 ? 5 : 14; let n = 0;
      const order = [...data.current].sort((a, b) => Number(b.key === pick.current) - Number(a.key === pick.current));
      const edge = r.getBoundingClientRect(); for (const e of r.parentElement!.querySelectorAll('.lead,.card,.search,.bottom,.panel,.zoom')) { const q = e.getBoundingClientRect(); taken.push([q.left - edge.left, q.top - edge.top, q.right - edge.left, q.bottom - edge.top]); }
      // Names must not cover the lights themselves.
      for (const g of order.slice(0, 24)) { const v = g.matches[0]!.venue, p = globe.project(v.lat, v.lng); if (p.visible && g.minZoom <= z + 0.3) { const q = g.size * 0.8; taken.push([p.x - q, p.y - q * 0.8, p.x + q, p.y + q * 0.8]); } }
      for (const g of order) {
        const el = r.querySelector<HTMLElement>(`[data-key="${CSS.escape(g.key)}"]`); if (!el) continue;
        const v = g.matches[0]!.venue, p = globe.project(v.lat, v.lng); let ok = p.visible && g.minZoom <= z + 0.3 && n < room;
        if (ok) {
          const sig = `${g.key}|${el.textContent}`; let s = size.get(sig); if (!s) { s = [el.offsetWidth, el.offsetHeight]; if (s[0]) size.set(sig, s); }
          const gap = g.size * Math.min(1 + 0.16 * Math.max(0, z - 2), 2.6) * 1.35 + 6, w = r.clientWidth;
          const spots: [number, number][] = [[p.x + gap, p.y - s[1] / 2], [p.x - gap - s[0], p.y - s[1] / 2], [p.x - s[0] / 2, p.y - gap - s[1]], [p.x - s[0] / 2, p.y + gap]];
          const at = spots.find(([x, y]) => x > 6 && x + s![0] < w - 6 && y > 4 && !taken.some((t) => x < t[2] + 4 && x + s![0] > t[0] - 4 && y < t[3] + 3 && y + s![1] > t[1] - 3));
          if (at) { el.style.transform = `translate(${Math.round(at[0])}px,${Math.round(at[1])}px)`; taken.push([at[0], at[1], at[0] + s[0], at[1] + s[1]]); n++; } else ok = false;
        }
        if (el.hidden === ok) el.hidden = !ok; // keep it out of the tab order while unseen
        el.style.visibility = ok ? 'visible' : 'hidden';
      }
    };
    globe.map.on('render', place); place(); return () => { globe.map.off('render', place); };
  }, [globe]);
  const mark = (t: { id: string; name: string }) => <Badge mini name={t.name} {...(colours[t.id] ? { colours: colours[t.id]! } : {})} />;
  return <div className="labels" ref={root}>{list.map((g) => {
    const m = g.view.match ?? g.matches[0]!, v = g.view;
    return <button type="button" key={g.key} data-key={g.key} data-state={v.state} data-chosen={g.key === chosen || undefined} data-goal={v.goalFlash || undefined} style={{ visibility: 'hidden' }} onClick={() => onPick(g.key)}>
      <b><span>{mark(m.home)}{m.home.name}</span>{v.score && v.sides ? <i>{v.sides.home}</i> : null}</b><b><span>{mark(m.away)}{m.away.name}</span>{v.score && v.sides ? <i>{v.sides.away}</i> : null}</b><small>{v.state === 'in-progress' && !v.label.startsWith('Kicks') ? 'Kicked off, no live score' : v.label}{g.matches.length > 1 ? ` · ${g.matches.length} matches here` : ''}</small></button>; })}</div>;
}
