import { ViewTransition } from 'react';
import { Go } from '@/components/ui/Go';
import type { Metadata } from 'next';
import { FindStadium } from '@/components/pages/FindStadium';
import { Plan } from '@/components/stadium/Plan';
import { Badge, Flag } from '@/components/ui/Emblem';
import { flagOf } from '@/lib/emblem';
import { markOf } from '@/lib/emblems';
import { Foot } from '@/components/ui/Foot';
import { stadiumById, stadiums } from '@/lib/data';
import { story, storyIds } from '@/lib/stories';
export const metadata: Metadata = { title: 'Stadiums', description: 'Forty stadiums with their stories, and thousands more to search.', alternates: { canonical: '/stadiums' } };
const big = (() => { const by = new Map<string, typeof stadiums>(); for (const s of stadiums) if (s.tier !== 'C' && (s.capacity ?? 0) >= 20000) by.set(s.country, [...(by.get(s.country) ?? []), s]); return [...by].sort((a, b) => a[0].localeCompare(b[0])); })();
export default function Page() {
  const told = storyIds().map((id) => ({ s: stadiumById.get(id)!, t: story(id)!, mark: markOf(stadiumById.get(id)!) })).sort((a, b) => a.s.name.localeCompare(b.s.name));
  return <><main className="page" id="main"><h1>Stadiums</h1><p className="intro">{told.length} grounds with their full story. {stadiums.length.toLocaleString('en-GB')} in all, by name, club, city or country.</p><FindStadium />
    <section aria-labelledby="stories"><h2 id="stories">Grounds with a story</h2><ul className="grounds">{told.map(({ s, t, mark }) => <li key={s.id}><Go href={`/stadium/${s.id}`}><ViewTransition name={`ground-${s.id}`} share="ground-grow"><div><Plan capacity={t.capacity[0]} shape={t.shape} quiet small /></div></ViewTransition><h3>{s.name}</h3>{mark.clubs.length ? <span className="pins">{mark.clubs.map((c) => <Badge key={c.name} {...c} />)}</span> : null}<p><Flag src={mark.flag} />{s.city}, {s.country}</p></Go></li>)}</ul></section>
    <section aria-labelledby="all"><h2 id="all">Large grounds by country</h2><p className="note">20,000 places or more. Smaller ones are in the search.</p><div className="countries">{big.map(([c, l]) => <details key={c}><summary><Flag src={flagOf(c)} />{c} <span>{l.length}</span></summary><ul>{[...l].sort((a, b) => (b.capacity ?? 0) - (a.capacity ?? 0)).map((s) => <li key={s.id}><Go href={`/stadium/${s.id}`}>{s.name}</Go> <span>{[s.city, (story(s.id)?.capacity[0] ?? s.capacity)?.toLocaleString('en-GB')].filter(Boolean).join(', ')}</span></li>)}</ul></details>)}</div></section></main><Foot /></>;
}
