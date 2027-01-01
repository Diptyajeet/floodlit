import fs from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { Plan, type Shape } from '@/components/stadium/Plan';
import { site } from '@/site.config';
import type { Match } from './football/types';
import { clock, longDate } from './football/time';
const dir = path.join(process.cwd(), 'assets/fonts');
let fonts: Promise<{ name: string; data: Buffer; weight: 600; style: 'normal' }[]> | null = null;
const load = () => (fonts ??= Promise.all(['latin', 'latin-ext', 'vietnamese'].map(async (s) => ({ name: s === 'latin' ? 'Barlow' : `Barlow-${s}`, data: await fs.readFile(path.join(dir, `barlow-condensed-${s}-600.ttf`)), weight: 600 as const, style: 'normal' as const }))));
const face = 'Barlow, Barlow-latin-ext, Barlow-vietnamese';
async function card(body: React.ReactElement, cache: string) {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0b1814', color: '#eef1ea', padding: '52px 64px 44px', fontFamily: face }}>{body}<div style={{ display: 'flex', alignItems: 'center', fontSize: 34, color: '#fff0c9' }}>{site.name}</div></div>, { width: 1200, height: 630, fonts: await load(), headers: { 'Cache-Control': cache } });
}
const fit = (s: string, big: number, room: number) => Math.round(Math.min(big, (room / Math.max(1, s.length)) * 2.25));
export const stadiumCard = (s: { name: string; where: string; capacity?: number; shape: Shape; line?: string }) => card(<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', height: 440 }}>
  <div style={{ display: 'flex', flexDirection: 'column', width: s.capacity ? 560 : 1040 }}><div style={{ display: 'flex', fontSize: s.name.length > 26 ? 70 : 92, lineHeight: 0.98 }}>{s.name}</div><div style={{ display: 'flex', fontSize: 38, color: '#a9b8af', marginTop: 18 }}>{s.where}</div>{s.capacity ? <div style={{ display: 'flex', fontSize: 38, marginTop: 10 }}>{`${s.capacity.toLocaleString('en-GB')} places`}</div> : null}</div>
  {s.capacity ? <div style={{ display: 'flex', width: 480, height: 384 }}>{drawn(s.capacity, s.shape)}</div> : null}</div>, 'public, max-age=86400');
// The card renderer wants a fixed size on the drawing itself.
function drawn(capacity: number, shape: Shape) { const el = Plan({ capacity, shape, quiet: true }); return <svg {...el.props} width={480} height={384} fill="none" />; }
export const matchCard = (m: Match, now: number) => {
  const live = ['live', 'half-time', 'extra-time', 'penalties'].includes(m.status), done = m.status === 'finished', score = m.score && (live || done) ? m.score : null, state = m.status === 'postponed' ? 'Postponed' : m.status === 'cancelled' ? 'Cancelled' : done ? 'Full time' : live ? `Live at ${clock(now, 'UTC')} UTC` : m.kickoff ? `${clock(m.kickoff, m.venue.tz)} at the ground` : 'Time to be confirmed';
  const side = (n: string, g?: number) => <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}><div style={{ display: 'flex', fontSize: fit(n, 104, 900), lineHeight: 1.05 }}>{n}</div>{g === undefined ? null : <div style={{ display: 'flex', fontSize: 112 }}>{String(g)}</div>}</div>;
  return card(<div style={{ display: 'flex', flexDirection: 'column' }}><div style={{ display: 'flex', fontSize: 34, color: '#a9b8af' }}>{`${m.competition.name}${m.rivalry ? `, ${m.rivalry}` : ''}`}</div><div style={{ display: 'flex', flexDirection: 'column', margin: '26px 0 26px' }}>{side(m.home.name, score?.home)}{side(m.away.name, score?.away)}</div><div style={{ display: 'flex', fontSize: 38, color: '#fff0c9' }}>{`${state}${m.status === 'finished' ? '' : ''}`}</div><div style={{ display: 'flex', fontSize: 34, color: '#a9b8af', marginTop: 8 }}>{`${longDate(m.date)}. ${m.venue.name}, ${m.venue.city}`}</div></div>, 'public, max-age=60');
};
export const homeCard = () => card(<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', height: 440 }}><div style={{ display: 'flex', fontSize: 84, lineHeight: 1.02, width: 560 }}>See where in the world football is being played today.</div><div style={{ display: 'flex', width: 480, height: 384 }}>{drawn(66000, { tiers: 2, roof: 'full', form: 'bowl', track: false })}</div></div>, 'public, max-age=86400');
