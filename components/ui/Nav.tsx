'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { site } from '@/site.config';
const PAGES = [['/matches', 'Matches'], ['/stadiums', 'Stadiums'], ['/world-cups', 'World Cups'], ['/derbies', 'Derbies'], ['/extremes', 'Extremes'], ['/play', 'Guess the ground'], ['/my-club', 'My club'], ['/visited', 'Visited'], ['/how-it-works', 'How it works'], ['/about', 'About']] as const;
export function Nav() {
  const path = usePathname(), menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (menu.current) menu.current.open = false; }, [path]);
  const links = PAGES.map(([h, t]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined}>{t}</Link>);
  return <header className="top"><Link href="/" className="brand"><svg viewBox="0 0 28 22" aria-hidden="true"><ellipse cx="14" cy="11" rx="9" ry="6.4" /><path d="M14 4.6v12.8" /><circle cx="4" cy="3.5" r="2.4" /><circle cx="24" cy="3.5" r="2.4" /><circle cx="4" cy="18.5" r="2.4" /><circle cx="24" cy="18.5" r="2.4" /></svg>{site.name}</Link>
    <nav aria-label="Main" className="wide-nav">{links}</nav>
    <details className="menu" ref={menu}><summary>Menu</summary><nav aria-label="Main">{links}</nav></details></header>;
}
