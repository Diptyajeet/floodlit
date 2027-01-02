'use client';
import { Go } from '@/components/ui/Go';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from '@/components/app/Search';
import type { Globe } from '@/components/globe/engine';
import { Plan, type Shape } from '@/components/stadium/Plan';
import { hint, dayNumber, pickOfDay, TRIES } from '@/lib/daily';
import { useStored } from '@/lib/useStored';
export interface Ground { id: string; name: string; city: string; country: string; region: string; lat: number; lng: number; capacity: number; shape: Shape; opened: string }
interface Save { day: string; tries: string[] }
/** The streets around the ground, without any names. */
function Around({ lat, lng }: { lat: number; lng: number }) {
  const box = useRef<HTMLDivElement>(null), [none, setNone] = useState(false);
  useEffect(() => { let g: Globe | null = null, dead = false; void import('@/components/globe/engine').then(({ Globe: G, hasWebGL }) => { if (dead || !box.current) return; if (!hasWebGL()) return setNone(true); g = new G({ container: box.current, center: [lng, lat], zoom: 14.3, plain: true, nameless: true, reducedMotion: true, onPick: () => undefined, onHover: () => undefined, onMove: () => undefined, onReady: () => undefined, onStill: () => undefined, onLost: () => setNone(true) }); }).catch(() => setNone(true)); return () => { dead = true; g?.destroy(); }; }, [lat, lng]);
  return none ? <p className="note">This browser cannot draw the map. The drawing and the hints are enough to play.</p> : <><div className="around" ref={box} role="img" aria-label="Map of the streets around the ground, without names" /><p className="credit">Map: <a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></p></>;
}
export function Play({ grounds }: { grounds: Ground[] }) {
  const [day, setDay] = useState<string | null>(null), [save, setSave, ready] = useStored<Save | null>('floodlit.play', null), [say, setSay] = useState('');
  useEffect(() => { const s = () => setDay(new Date().toISOString().slice(0, 10)); s(); const t = setInterval(s, 30_000); return () => clearInterval(t); }, []);
  const by = useMemo(() => new Map(grounds.map((g) => [g.id, g])), [grounds]), only = useMemo(() => new Set(by.keys()), [by]), answer = day ? by.get(pickOfDay([...by.keys()], day))! : null;
  if (!day || !answer || !ready) return <p className="note" role="status">Opening today’s ground…</p>;
  const tries = save?.day === day && Array.isArray(save.tries) ? save.tries.filter((t) => by.has(t)).slice(0, TRIES) : [], won = tries.includes(answer.id), over = won || tries.length >= TRIES;
  const clues = [`It holds ${answer.capacity.toLocaleString('en-GB')} people.`, `It opened in ${answer.opened}.`, `It is in ${answer.region}.`, `The country is ${answer.country}.`, `The city begins with ${answer.city[0]}.`].slice(0, tries.length);
  const guess = (id: string, name: string) => { if (over) return; if (tries.includes(id)) { setSay(`You already tried ${name}.`); return; } setSave({ day, tries: [...tries, id] }); if (id === answer.id) setSay('Right.'); else { const h = hint(by.get(id)!, answer); setSay(`Not ${name}. Go ${h.km.toLocaleString('en-GB')} km ${h.way}.`); } };
  const text = `Floodlit, ground ${dayNumber(day) + 1}: ${won ? tries.length : 'X'}/${TRIES}\n${tries.map((t) => (t === answer.id ? 'Right' : `${hint(by.get(t)!, answer).km.toLocaleString('en-GB')} km off`)).join('\n')}\n${typeof location === 'undefined' ? '' : `${location.origin}/play`}`;
  return <div className="play-grid"><figure><Plan capacity={answer.capacity} shape={answer.shape} label="Plan drawing of today’s ground" /><figcaption>Its shape, tiers and roof</figcaption></figure><div><Around lat={answer.lat} lng={answer.lng} /></div>
    <section aria-label="Your guesses"><p className="tries">{over ? (won ? `Right in ${tries.length}.` : 'Out of tries.') : `Try ${tries.length + 1} of ${TRIES}`}</p>
      {over ? <div className="answer"><h2><Go href={`/stadium/${answer.id}`}>{answer.name}</Go></h2><p>{answer.city}, {answer.country}. A new ground comes at midnight UTC.</p><p className="actions"><button type="button" className="ghost" onClick={() => void navigator.clipboard.writeText(text).then(() => setSay('Result copied.')).catch(() => setSay('Copying is blocked in this browser.'))}>Copy my result</button></p></div> : <div className="find"><Search only={only} placeholder="Name a stadium, club or city" onPick={(e) => guess(e[0], e[1])} /></div>}
      <p role="status" className="note">{say}</p>
      <ol className="guesses">{tries.map((t) => { const g = by.get(t)!, h = hint(g, answer); return <li key={t}><b>{g.name}</b>{t === answer.id ? <span>Right</span> : <span>{h.km.toLocaleString('en-GB')} km {h.way} <svg viewBox="0 0 20 20" aria-hidden="true" style={{ rotate: `${h.deg}deg` }}><path d="M10 17V3M5 8l5-5 5 5" /></svg></span>}</li>; })}</ol>
      {clues.length && !won ? <><h2>Clues</h2><ul className="clues">{clues.map((c) => <li key={c}>{c}</li>)}</ul></> : null}</section>
    <p className="note names">{grounds.length} grounds can come up: <Go href="/stadiums#stories">those with a story</Go>.</p></div>;
}
