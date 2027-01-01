import { site } from '@/site.config';
export function Foot() { return <footer className="foot"><span>Made by {site.credit}</span><a href="/how-it-works">How it works</a><a href="/about">About and credits</a></footer>; }
