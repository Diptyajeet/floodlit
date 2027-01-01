import type { Metadata } from 'next';
import { WorldCups, type Cup } from '@/components/pages/WorldCups';
import { Foot } from '@/components/ui/Foot';
import pages from '@/data/atlas-sources.json';
import cups from '@/data/world-cups.json';
import type { PageRecord } from '@/lib/stories';
export const metadata: Metadata = { title: 'World Cup time machine', description: 'Every men’s World Cup since 1930: the hosts, the stadiums and the finals.', alternates: { canonical: '/world-cups' } };
export default function Page() { const src = pages as Record<string, PageRecord>; return <><main className="page broad" id="main"><h1>World Cup time machine</h1><p className="intro">Every men’s tournament since 1930, with its stadiums and its final.</p><WorldCups cups={(cups as unknown as Omit<Cup, 'url'>[]).map((c) => ({ ...c, url: src[c.source]!.url }))} /></main><Foot /></>; }
