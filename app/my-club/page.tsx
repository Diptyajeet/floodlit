import type { Metadata } from 'next';
import { MyClub } from '@/components/pages/MyClub';
import { Foot } from '@/components/ui/Foot';
import { LEAGUES } from '@/lib/providers/file';
export const metadata: Metadata = { title: 'My club', description: 'Choose a club and the globe opens on its next match. Export its matches to your calendar.', alternates: { canonical: '/my-club' } };
export default function Page() { return <><main className="page" id="main"><h1>My club</h1><p className="intro">Choose a club and the globe opens on its next match. Your choice stays in this browser. We never see it.</p><MyClub leagues={Object.fromEntries(Object.values(LEAGUES).map((l) => [l.id, { name: l.name, country: l.country }]))} /></main><Foot /></>; }
