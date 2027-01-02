'use client';
import { Go } from '@/components/ui/Go';
import { useRef, useState } from 'react';
import { Search } from '@/components/app/Search';
import { PlaceGlobe } from '@/components/places/PlaceGlobe';
import { plural } from '@/lib/display';
import { shortDate } from '@/lib/football/time';
import { VISITED_KEY, useStored, type Visited } from '@/lib/useStored';
const good = (x: unknown): x is Visited => !!x && typeof x === 'object' && !Array.isArray(x) && Object.entries(x).every(([k, v]) => /^[a-z0-9-]{1,120}$/.test(k) && v && typeof v === 'object' && ['n', 'c', 'k', 'd'].every((f) => typeof (v as Record<string, unknown>)[f] === 'string') && Array.isArray((v as { at: unknown }).at) && (v as { at: unknown[] }).at.length === 2 && (v as { at: unknown[] }).at.every((n) => typeof n === 'number' && Math.abs(n) <= 180));
export function VisitedLog() {
  const [v, setV, ready] = useStored<Visited>(VISITED_KEY, {}), [on, setOn] = useState<string | null>(null), [say, setSay] = useState(''), [sure, setSure] = useState(false), file = useRef<HTMLInputElement>(null);
  if (!ready) return <p className="note">Loading…</p>;
  const list = Object.entries(v).sort((a, b) => b[1].d.localeCompare(a[1].d) || a[1].n.localeCompare(b[1].n)), lands = new Set(list.map(([, x]) => x.k)).size;
  const save = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(v, null, 1)], { type: 'application/json' })); a.href = u; a.download = 'floodlit-visited.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  const load = async (f: File) => { try { const x: unknown = JSON.parse(await f.text()); if (!good(x)) throw new Error(); setV({ ...v, ...x }); setSay(`${plural(Object.keys(x).length, 'ground')} read from the file.`); } catch { setSay('That file is not a Floodlit log. Nothing was changed.'); } };
  return <><div className="find"><Search placeholder="Add a stadium you have visited" onPick={(e) => { setV({ ...v, [e[0]]: { n: e[1], c: e[2], k: e[3], at: [e[4], e[5]], d: new Date().toISOString().slice(0, 10) } }); setOn(e[0]); setSay(`${e[1]} added.`); setSure(false); }} /></div><p className="note" role="status">{say}</p>
    {list.length ? <div className="atlas"><div className="atlas-map"><PlaceGlobe label="Globe of stadiums you have visited" places={list.map(([id, x]) => ({ id, name: x.n, lat: x.at[0], lng: x.at[1], strong: true }))} chosen={on} onPick={setOn} /></div>
      <div><h2>{plural(list.length, 'ground')} in {plural(lands, 'country', 'countries')}</h2><ul className="venues">{list.map(([id, x]) => <li key={id}><button type="button" onClick={() => setOn(id)} aria-pressed={on === id}>{x.n}</button><span>{[x.c, x.k].filter(Boolean).join(', ')}<br />Added {shortDate(x.d)} {x.d.slice(0, 4)}</span><Go href={`/stadium/${id}`} aria-label={`Stadium page of ${x.n}`}>Page</Go><button type="button" className="icon" aria-label={`Remove ${x.n}`} onClick={() => { const n = { ...v }; delete n[id]; setV(n); setSay(`${x.n} removed.`); }}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg></button></li>)}</ul></div></div> : <p className="empty">No grounds yet. Search for one above, or press “I have been here” on a stadium page.</p>}
    <p className="actions">{list.length ? <button type="button" className="ghost" onClick={save}>Save to a file</button> : null}<button type="button" className="ghost" onClick={() => file.current?.click()}>Read from a file</button>{list.length ? <button type="button" className="ghost" onClick={() => { if (!sure) { setSure(true); return; } setV({}); setSure(false); setSay('Your log is empty.'); }}>{sure ? 'Yes, delete all of it' : 'Delete the log'}</button> : null}</p>
    <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Log file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(f); e.target.value = ''; }} /></>;
}
/** The button on a stadium page. */
export function BeenHere({ id, n, c, k, at }: { id: string; n: string; c: string; k: string; at: [number, number] }) {
  const [v, setV, ready] = useStored<Visited>(VISITED_KEY, {}), on = !!v[id];
  // Drawn from the start, so that it never pushes another button away from under a finger.
  return <button type="button" className="ghost" disabled={!ready} aria-pressed={on} onClick={() => { const x = { ...v }; if (on) delete x[id]; else x[id] = { n, c, k, at, d: new Date().toISOString().slice(0, 10) }; setV(x); }}>{on ? 'Visited' : 'I have been here'}</button>;
}
