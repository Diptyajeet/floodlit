'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Flag } from '@/components/ui/Emblem';
import { flagOf } from '@/lib/emblem';
import { normal } from '@/lib/football/venue';
export type Entry = [id: string, name: string, city: string, country: string, lat: number, lng: number, tier: 'A' | 'B' | 'C', capacity: number, clubs: string];
let cache: Promise<{ e: Entry; t: string }[]> | null = null;
export const loadSearch = () => (cache ??= fetch('/data/search.json').then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((a: Entry[]) => a.map((e) => ({ e, t: ` ${normal(`${e[1]} ${e[2]} ${e[3]} ${e[8]}`)}` }))).catch((x) => { cache = null; throw x; }));
export function Search({ onPick, placeholder = 'Club, stadium, city or country', only }: { onPick(e: Entry): void; placeholder?: string; only?: ReadonlySet<string> }) {
  const [q, setQ] = useState(''), [all, setAll] = useState<{ e: Entry; t: string }[] | null>(null), [i, setI] = useState(0), [open, setOpen] = useState(false), [bad, setBad] = useState(false);
  const id = useId(), box = useRef<HTMLDivElement>(null);
  const ready = () => { void loadSearch().then((a) => { setAll(a); setBad(false); }).catch(() => setBad(true)); };
  const hits = useMemo(() => {
    const words = normal(q).split(' ').filter(Boolean); if (!all || normal(q).length < 2) return [];
    const r: { e: Entry; s: number }[] = [];
    for (const { e, t } of all) { if ((only && !only.has(e[0])) || !words.every((w) => t.includes(w))) continue; r.push({ e, s: ({ A: 60, B: 30, C: 0 })[e[6]] + (words.every((w) => t.includes(` ${w}`)) ? 40 : 0) + (normal(e[1]).startsWith(words[0]!) ? 15 : 0) + Math.min(20, e[7] / 5000) }); }
    return r.sort((a, b) => b.s - a.s).slice(0, 8).map((x) => x.e);
  }, [q, all, only]);
  useEffect(() => { setI(0); }, [q]);
  useEffect(() => { const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener('pointerdown', out); return () => document.removeEventListener('pointerdown', out); }, []);
  const pick = (e: Entry) => { onPick(e); setOpen(false); setQ(''); };
  const show = open && normal(q).length >= 2;
  return (
    <div className="search" ref={box}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l5 5" /></svg>
      <input type="search" role="combobox" aria-label="Search stadiums and clubs" aria-expanded={show} aria-controls={id} aria-autocomplete="list" aria-activedescendant={show && hits[i] ? `${id}-${i}` : undefined} placeholder={placeholder} value={q} autoComplete="off"
        onFocus={() => { ready(); setOpen(true); }} onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(hits.length - 1, x + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); } else if (e.key === 'Enter' && hits[i]) { e.preventDefault(); pick(hits[i]!); } else if (e.key === 'Escape') setOpen(false); }} />
      <div id={id} role="listbox" aria-label="Results" hidden={!show}>
        {hits.map((e, n) => <div key={e[0]} id={`${id}-${n}`} role="option" aria-selected={n === i} onPointerDown={(x) => { x.preventDefault(); pick(e); }} onPointerEnter={() => setI(n)}><b>{e[1]}</b><span><Flag src={flagOf(e[3])} />{[e[2], e[3]].filter(Boolean).join(', ')}{e[8] ? ` · ${e[8]}` : ''}</span></div>)}
        {show && !hits.length ? <p role="status">{bad ? 'Search could not load. Check your connection.' : all ? 'Nothing found with that name.' : 'Loading the stadium index…'}</p> : null}
      </div>
    </div>);
}
