import { FloodlitApp } from '@/components/app/FloodlitApp';
import { seasonEnd } from '@/lib/providers/file';
export default function Page() { return <><FloodlitApp lastDay={seasonEnd} /><noscript><p className="noscript">The globe needs JavaScript. The <a href="/stadiums">stadium pages</a> work without it.</p></noscript></>; }
