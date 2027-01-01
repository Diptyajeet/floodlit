import type { Metadata } from 'next';
import Link from 'next/link';
import { FindStadium } from '@/components/pages/FindStadium';
import { Foot } from '@/components/ui/Foot';
export const metadata: Metadata = { title: 'Page not found' };
export default function NotFound() { return <><main className="page" id="main"><h1>Over the bar</h1><p className="intro">There is no page at this address. Search for a stadium, or go back to <Link href="/">the globe</Link>.</p><FindStadium /></main><Foot /></>; }
