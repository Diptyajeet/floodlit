import type { Metadata } from 'next';
import { Atlas } from '@/components/pages/Atlas';
import { Foot } from '@/components/ui/Foot';
import pages from '@/data/atlas-sources.json';
import extremes from '@/data/extremes.json';
import type { PageRecord } from '@/lib/stories';
export const metadata: Metadata = { title: 'Extremes', description: 'The highest, largest, oldest and most northern football grounds, and some in strange places.', alternates: { canonical: '/extremes' } };
export default function Page() {
  const src = pages as Record<string, PageRecord>, slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const groups = [...new Set(extremes.map((x) => x.group))].map((g) => ({ name: g, items: extremes.filter((x) => x.group === g).map((x) => ({ id: slug(x.name), title: x.name, sub: x.place, value: x.value, text: x.text, lat: x.lat!, lng: x.lng!, ...('id' in x && x.id ? { href: `/stadium/${x.id}` } : {}), source: src[x.source]! })) }));
  return <><main className="page broad" id="main"><h1>Extremes</h1><p className="intro">Football is played higher, further north and in odder places than you might think.</p><Atlas groups={groups} label="Globe of extreme grounds" /></main><Foot /></>;
}
