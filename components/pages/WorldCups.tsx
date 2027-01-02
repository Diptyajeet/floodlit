'use client';
import { Go } from '@/components/ui/Go';
import { useEffect, useRef, useState } from 'react';
import { PlaceGlobe } from '@/components/places/PlaceGlobe';
import { setAddress } from '@/lib/address';
export interface Cup { year: number; hosts: string; teams: number; matches: number | null; goals: number | null; venues: { name: string; id?: string; city?: string; lat: number; lng: number; final?: boolean }[]; final: { a: string; b: string; score: number[]; details: string; ground: string; city: string; crowd: string } | null; line: string; source: string; url: string }
export function WorldCups({ cups }: { cups: Cup[] }) {
  const [i, setI] = useState(cups.length - 1), [on, setOn] = useState<string | null>(null), strip = useRef<HTMLDivElement>(null), c = cups[i]!;
  useEffect(() => { const y = Number(location.hash.slice(1)), n = cups.findIndex((x) => x.year === y); if (n >= 0) setI(n); }, [cups]);
  const go = (n: number) => { if (n < 0 || n >= cups.length) return; setI(n); setOn(null); setAddress(`#${cups[n]!.year}`); };
  useEffect(() => { const s = strip.current, el = s?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (s && el) s.scrollTo({ left: el.offsetLeft - s.clientWidth / 2 + el.clientWidth / 2 }); }, [i]);
  const key = (v: Cup['venues'][number]) => `${c.year}-${v.name}-${v.lat}`, f = c.final;
  return <><div className="years" ref={strip} role="group" aria-label="Choose a tournament" onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = i + d; if (n < 0 || n >= cups.length) return; go(n); (e.currentTarget.children[n] as HTMLElement).focus(); }}>{cups.map((x, n) => <button type="button" key={x.year} aria-pressed={n === i} tabIndex={n === i ? 0 : -1} onClick={() => go(n)}>{x.year}</button>)}</div>
    <div className="atlas"><div className="atlas-map"><PlaceGlobe label={`Globe of the ${c.year} World Cup stadiums`} places={c.venues.map((v) => ({ id: key(v), name: v.name, lat: v.lat, lng: v.lng, strong: !!v.final }))} chosen={on ?? key(c.venues.find((v) => v.final)!)} onPick={setOn} /></div>
      <div aria-live="polite"><h2 className="cup-title">{c.hosts} {c.year}</h2><p className="cup-line">{c.line}</p>
        {f ? <div className="cup-final"><p className="note">The final</p><p className="result"><span>{f.a}</span><b>{f.score[0]}–{f.score[1]}</b><span>{f.b}</span></p><p className="note">{f.details ? `${f.details}. ` : ''}{f.ground}, {f.city}{f.crowd ? `, before ${f.crowd} people` : ''}.</p></div> : null}
        <dl className="stats">{([['Teams', c.teams], ['Matches', c.matches], ['Goals', c.goals], ['Stadiums', c.venues.length]] as const).map(([k, v]) => v ? <div key={k}><dt>{k}</dt><dd>{v}</dd></div> : null)}</dl>
        <h3>Stadiums</h3><ul className="venues">{[...c.venues].sort((a, b) => Number(!!b.final) - Number(!!a.final)).map((v) => <li key={key(v)}><button type="button" onClick={() => setOn(key(v))} aria-pressed={on === key(v)}>{v.name}</button><span>{[v.city, v.final ? (f ? 'the final' : 'the deciding match') : null].filter(Boolean).join(', ')}</span>{v.id ? <Go href={`/stadium/${v.id}`} aria-label={`Stadium page of ${v.name}`}>Page</Go> : null}</li>)}</ul>
        <p className="source">Names are those used today. Source: <a href={c.url} rel="noopener">{c.source}, Wikipedia</a>.</p></div></div></>;
}
