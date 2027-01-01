'use client';
import { useMemo } from 'react';
import type { Match } from '@/lib/football/types';
import { matchViewAt } from '@/lib/display';
import { importance } from '@/lib/football/importance';
import { MatchRow } from './MatchRow';
export function MatchList({ matches, at, tz, ahead, onPick }: { matches: Match[]; at: number; tz: string; ahead: boolean; onPick?: (m: Match) => void }) {
  const groups = useMemo(() => {
    const by = new Map<string, { name: string; country: string; list: Match[]; top: number }>();
    for (const m of matches) { const g = by.get(m.competition.id) ?? { name: m.competition.name, country: m.competition.country, list: [], top: 0 }; g.list.push(m); g.top = Math.max(g.top, importance(m).total); by.set(m.competition.id, g); }
    for (const g of by.values()) g.list.sort((a, b) => (a.kickoff ?? '~').localeCompare(b.kickoff ?? '~') || a.home.name.localeCompare(b.home.name));
    return [...by.entries()].sort((a, b) => b[1].top - a[1].top);
  }, [matches]);
  return <div className="list">{groups.map(([id, g]) => (
    <section key={id} aria-labelledby={`c-${id}`}><h3 id={`c-${id}`}>{g.name} <span>{g.country}</span></h3>
      <ul>{g.list.map((m) => <li key={m.id}><MatchRow m={m} v={matchViewAt(m, new Date(at), tz, ahead)} tz={tz} {...(onPick ? { onPick } : {})} /></li>)}</ul></section>))}</div>;
}
