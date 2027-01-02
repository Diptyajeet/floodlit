'use client';
import { Go } from '@/components/ui/Go';
import { useEffect, useRef, useState } from 'react';
import { PlaceGlobe } from '@/components/places/PlaceGlobe';
export interface Entry { id: string; title: string; sub: string; value?: string; text: string; note?: string; lat: number; lng: number; href?: string; linkText?: string; source: { title: string; url: string } }
/** A list of places with a story, beside a globe that follows the one being read. */
export function Atlas({ groups, label }: { groups: { name: string | null; items: Entry[] }[]; label: string }) {
  const all = groups.flatMap((g) => g.items), [on, setOn] = useState(all[0]!.id), list = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = location.hash.slice(1); if (all.some((x) => x.id === h)) setOn(h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (id: string) => { setOn(id); document.getElementById(id)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return <div className="atlas"><div className="atlas-map"><PlaceGlobe whole label={label} places={all.map((x) => ({ id: x.id, name: x.title, lat: x.lat, lng: x.lng, strong: x.id === on }))} chosen={on} onPick={pick} /></div>
    <div ref={list}>{groups.map((g) => <section key={g.name ?? 'all'} aria-label={g.name ?? label}>{g.name ? <h2>{g.name}</h2> : null}<ul className="entries">{g.items.map((x) => { const H = g.name ? 'h3' : 'h2'; return <li key={x.id} id={x.id} data-on={x.id === on || undefined}>
      <div className="entry-head"><div><H>{x.title}</H><p>{x.sub}</p></div>{x.value ? <b className="big">{x.value}</b> : null}</div><p>{x.text}</p>{x.note ? <p className="note">{x.note}</p> : null}
      <p className="entry-links"><button type="button" aria-pressed={x.id === on} onClick={() => setOn(x.id)}>Show on the globe<span className="sr">: {x.title}</span></button>{x.href ? <Go href={x.href}>{x.linkText ?? 'Stadium page'}</Go> : null}<a className="src" href={x.source.url} rel="noopener">Source: {x.source.title}</a></p></li>; })}</ul></section>)}</div></div>;
}
