'use client';
import { useEffect, useId, useState } from 'react';
import type { ClubInfo } from '@/components/app/FloodlitApp';
let cache: Promise<Record<string, ClubInfo>> | null = null;
export const loadClubs = () => (cache ??= fetch('/data/clubs.json').then((r) => { if (!r.ok) throw new Error(); return r.json(); }).catch((e) => { cache = null; throw e; }));
export function useClubs() { const [c, setC] = useState<Record<string, ClubInfo> | null>(null); useEffect(() => { void loadClubs().then(setC).catch(() => setC({})); }, []); return c; }
export function ClubPicker({ leagues, value, onPick }: { leagues: Record<string, { name: string; country: string }>; value: string | null; onPick(id: string): void }) {
  const clubs = useClubs(), id = useId(); if (!clubs) return <p className="note">Loading the clubs…</p>;
  const by = Object.entries(leagues).map(([l, x]) => [x, Object.entries(clubs).filter(([, c]) => c.l === l).sort((a, b) => a[1].n.localeCompare(b[1].n))] as const).filter(([, c]) => c.length);
  return <div className="field"><label htmlFor={id}>Your club</label><select id={id} value={value ?? ''} onChange={(e) => onPick(e.target.value)}><option value="">Choose a club</option>{by.map(([l, c]) => <optgroup key={l.name + l.country} label={`${l.name}, ${l.country}`}>{c.map(([k, x]) => <option key={k} value={k}>{x.n}</option>)}</optgroup>)}</select></div>;
}
