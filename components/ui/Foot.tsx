import { Go } from '@/components/ui/Go';
import { site } from '@/site.config';
export function Foot() { return <footer className="foot"><span>Made by {site.credit}</span><Go href="/how-it-works">How it works</Go><Go href="/about">About and credits</Go></footer>; }
