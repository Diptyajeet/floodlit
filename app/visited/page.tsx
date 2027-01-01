import type { Metadata } from 'next';
import { VisitedLog } from '@/components/pages/Visited';
import { Foot } from '@/components/ui/Foot';
export const metadata: Metadata = { title: 'Visited', description: 'A private log of the stadiums you have been to, on your own globe.', alternates: { canonical: '/visited' } };
export default function Page() { return <><main className="page broad" id="main"><h1>Grounds you have visited</h1><p className="intro">Your log stays in this browser. Save it to a file to keep it safe or move it.</p><VisitedLog /></main><Foot /></>; }
