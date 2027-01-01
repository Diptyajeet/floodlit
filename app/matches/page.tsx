import type { Metadata } from 'next';
import { Matches } from '@/components/pages/Matches';
import { Foot } from '@/components/ui/Foot';
import { seasonEnd } from '@/lib/providers/file';
export const metadata: Metadata = { title: 'Matches', description: 'Every match in our leagues, by day, in your own time, and the longest away trips of the week.', alternates: { canonical: '/matches' } };
export default function Page() { return <><main className="page" id="main"><h1>Matches</h1><Matches lastDay={seasonEnd} /><noscript><p>The match list needs JavaScript. The <a href="/stadiums">stadium pages</a> work without it.</p></noscript></main><Foot /></>; }
