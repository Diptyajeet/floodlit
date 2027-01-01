import type { Metadata } from 'next';
import { Play, type Ground } from '@/components/pages/Play';
import { Foot } from '@/components/ui/Foot';
import { stadiumById } from '@/lib/data';
import { regionOf } from '@/lib/football/importance';
import { story, storyIds } from '@/lib/stories';
export const metadata: Metadata = { title: 'Guess the ground', description: 'One stadium a day, from its shape and the streets around it. Six tries.', alternates: { canonical: '/play' } };
const REGION = { europe: 'Europe', 'south-asia': 'South Asia', 'east-asia': 'East Asia', 'middle-east': 'the Middle East', africa: 'Africa', 'north-america': 'North America', 'south-america': 'South America', oceania: 'Oceania' } as const;
export default function Page() {
  const grounds: Ground[] = storyIds().map((id) => { const s = stadiumById.get(id)!, t = story(id)!; return { id, name: s.name, city: s.city ?? s.country, country: s.country, region: REGION[regionOf(s.lat, s.lng)], lat: s.lat, lng: s.lng, capacity: t.capacity[0], shape: t.shape, opened: (/present stadium dates/.test(t.opened[0]) ? t.opened[0].match(/\b(1[89]|20)\d\d\b/g)!.at(-1)! : /\b(1[89]|20)\d\d\b/.exec(t.opened[0])![0]) }; });
  return <><main className="page broad" id="main"><h1>Guess the ground</h1><p className="intro">One stadium a day, from its shape and the streets around it. Six tries, and every miss brings a clue.</p><Play grounds={grounds} /></main><Foot /></>;
}
