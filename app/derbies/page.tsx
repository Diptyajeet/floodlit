import type { Metadata } from 'next';
import { Atlas } from '@/components/pages/Atlas';
import { Foot } from '@/components/ui/Foot';
import pages from '@/data/atlas-sources.json';
import derbies from '@/data/derbies.json';
import { longDate } from '@/lib/football/time';
import { fileMatches, seasonEnd } from '@/lib/providers/file';
import type { PageRecord } from '@/lib/stories';
export const revalidate = 3600;
export const metadata: Metadata = { title: 'Derby atlas', description: 'The great football rivalries: where they live and why they matter.', alternates: { canonical: '/derbies' } };
export default function Page() {
  const today = new Date().toISOString().slice(0, 10), coming = fileMatches(today, seasonEnd).filter((m) => m.rivalry && m.status !== 'finished' && m.status !== 'cancelled').sort((a, b) => a.date.localeCompare(b.date)), src = pages as Record<string, PageRecord>;
  const items = derbies.map((d) => { const c = 'clubs' in d ? d.clubs : undefined, n = c ? coming.find((m) => c.includes(m.home.id) && c.includes(m.away.id)) : undefined; return { id: d.id, title: d.name, sub: `${d.names.join(' and ')}. ${d.ground}, ${d.city}`, text: d.why, lat: d.lat!, lng: d.lng!, href: `/stadium/${d.at}`, linkText: d.ground!, source: src[d.source]!, ...(n ? { note: `Next in our fixture lists: ${longDate(n.date)}, at ${n.venue.name}.${n.kickoff ? '' : ' The time is open and the date may move.'}` } : {}) }; });
  return <><main className="page broad" id="main"><h1>Derby atlas</h1><p className="intro">{items.length} rivalries, the ground where each one is loudest, and why they matter.</p><Atlas groups={[{ name: null, items }]} label="Globe of derbies" /></main><Foot /></>;
}
