import { ViewTransition } from 'react';
import { Go } from '@/components/ui/Go';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GroundToday } from '@/components/stadium/GroundToday';
import { Model } from '@/components/stadium/Model';
import { Plan, type Shape } from '@/components/stadium/Plan';
import { StepInside } from '@/components/stadium/StepInside';
import { BeenHere } from '@/components/pages/Visited';
import { Share } from '@/components/ui/Share';
import { Emblems, Flag } from '@/components/ui/Emblem';
import { flagOf } from '@/lib/emblem';
import { markOf } from '@/lib/emblems';
import { Foot } from '@/components/ui/Foot';
import { stadiumById, stadiums, type Stadium } from '@/lib/data';
import { partDate } from '@/lib/football/time';
import { distanceKm } from '@/lib/geo';
import { sourcePages, story, storyIds } from '@/lib/stories';

export const generateStaticParams = () => storyIds().map((slug) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };
const GROUND: Record<string, string> = { lawn: 'Grass', grass: 'Grass', 'artificial turf': 'Artificial turf', 'hybrid grass': 'Hybrid grass', 'desso grassmaster': 'Hybrid grass (GrassMaster)' };
const where = (s: Stadium) => [s.city, s.country].filter(Boolean).join(', ');
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = stadiumById.get((await params).slug); if (!s) return {};
  const t = story(s.id), description = t ? t.line[0] : `${s.name} in ${where(s)}${s.capacity ? `, capacity ${s.capacity.toLocaleString('en-GB')}` : ''}${s.clubs.length ? `. Home of ${s.clubs.join(', ')}` : ''}.`;
  return { title: `${s.name}, ${s.city ?? s.country}`, description, alternates: { canonical: `/stadium/${s.id}` }, openGraph: { title: s.name, description, type: 'article', images: [{ url: `/api/card/stadium/${s.id}`, width: 1200, height: 630, alt: `${s.name}, ${where(s)}` }] }, twitter: { card: 'summary_large_image' }, ...(s.tier === 'C' ? { robots: { index: false, follow: true } } : {}) };
}
export default async function Page({ params }: Props) {
  const s = stadiumById.get((await params).slug); if (!s) notFound();
  const t = story(s.id), cap = t?.capacity[0] ?? s.capacity;
  const order = t ? Object.keys(t.sources) : []; const src = (k: string) => <sup>{k.split(' ').map((x) => <a key={x} href={`#source-${x}`} aria-label={`Source ${order.indexOf(x) + 1}`}>{order.indexOf(x) + 1}</a>)}</sup>;
  const para = (c: readonly [string, string]) => <p key={c[0]}>{c[0]} {src(c[1])}</p>;
  const shape: Shape = t ? t.shape : { tiers: (cap ?? 0) > 45000 ? 2 : 1, roof: 'none', form: 'box', track: false };
  const mark = markOf(s), colours = mark.clubs.find((c) => c.colours)?.colours;
  const near = stadiums.filter((x) => x.id !== s.id && x.tier !== 'C').map((x) => ({ x, km: distanceKm(s, x) })).sort((a, b) => a.km - b.km).slice(0, 4);
  const facts: [string, React.ReactNode][] = [['City', where(s)], ['Capacity', cap ? <>{cap.toLocaleString('en-GB')}{t ? <small>{t.capacity[1]} {src(t.capacity[2])}</small> : s.capacityDate ? <small>{s.capacityDate.slice(0, 4)}</small> : null}</> : 'Not known'],
    ['Opened', t ? <>{t.opened[0]} {src(t.opened[1])}</> : s.opened ?? 'Not known'], ['Home of', t ? <>{t.home[0]} {src(t.home[1])}</> : s.clubs.length ? s.clubs.join(', ') : 'Not known'],
    ...(t?.surface ? [['Surface', <>{t.surface[0]} {src(t.surface[1])}</>] as [string, React.ReactNode]] : s.surface ? [['Surface', GROUND[s.surface.toLowerCase()] ?? s.surface] as [string, React.ReactNode]] : []),
    ...(t?.names?.length ? [['Also known as', <>{t.names.map((n, i) => <span key={n[0]} className="alias">{n[0]} {src(n[1])}{i < t.names!.length - 1 ? <br /> : null}</span>)}</>] as [string, React.ReactNode]] : s.aliases?.length ? [['Also known as', s.aliases.slice(0, 4).join(', ')] as [string, React.ReactNode]] : [])];
  return (<><main className="page ground" id="main">
    <header className="ground-head"><div><p className="crumb"><Go href={`/?ground=${s.id}`}>See it on the globe</Go></p><h1>{s.name}</h1><Emblems mark={mark} /><p className="intro">{t ? <>{t.line[0]} {src(t.line[1])}</> : where(s)}</p><div className="actions">{t ? <StepInside name={s.name} capacity={t.capacity[0]} shape={t.shape} {...(colours ? { colours } : {})} mark={mark} lat={s.lat} lng={s.lng} /> : null}<Share card={`/api/card/stadium/${s.id}`} link={`/stadium/${s.id}`} title={s.name} /><BeenHere id={s.id} n={s.name} c={s.city ?? ''} k={s.country} at={[s.lat, s.lng]} /></div></div>
      {cap ? <figure><ViewTransition name={`ground-${s.id}`} share="ground-grow"><div><Model name={s.name} capacity={cap} shape={shape} {...(colours ? { colours } : {})} mark={mark} lat={s.lat} lng={s.lng}><Plan capacity={cap} shape={shape} label={`Plan drawing of ${s.name}`} /></Model></div></ViewTransition><figcaption>{t ? 'Built from its capacity, tiers, roof and shape. An illustration, not a replica.' : 'A general model scaled to its capacity, not its real shape.'}</figcaption></figure> : null}</header>
    <div className="ground-body"><aside><dl className="identity">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><GroundToday id={s.id} place={{ lat: s.lat, lng: s.lng, tz: s.tz, city: s.city ?? s.country }} />{t?.visit ?? s.website ? <p><a className="ghost" href={t?.visit ?? s.website} rel="noopener">Official site</a></p> : null}</aside>
      <div>{t ? <>
        <section className="prose" aria-labelledby="story"><h2 id="story">The story</h2>{t.story.map((c) => para(c))}</section>
        <section aria-labelledby="nights"><h2 id="nights">Great nights</h2><ol className="nights">{t.nights.map((n) => <li key={n[0] + n[1]}><time dateTime={n[0]}>{partDate(n[0])}</time><h3>{n[1]}</h3><p>{n[2]} {src(n[3])}</p></li>)}</ol></section>
        <section aria-labelledby="records"><h2 id="records">Records</h2><dl className="records">{t.records.map((r) => <div key={r[0] + r[1]}><dt>{r[0]}</dt><dd><b>{r[1]}</b><span>{r[2]} {src(r[3])}</span></dd></div>)}</dl></section>
        {t.fans?.length ? <section className="prose" aria-labelledby="fans"><h2 id="fans">Fans and rivalries</h2>{t.fans.map((c) => para(c))}</section> : null}
        {t.hard?.length ? <section className="prose" aria-labelledby="hard"><h2 id="hard">Hard history</h2>{t.hard.map((c) => para(c))}</section> : null}
        {t.future?.length ? <section className="prose" aria-labelledby="future"><h2 id="future">What comes next</h2>{t.future.map((c) => para(c))}</section> : null}
        <section aria-labelledby="sources"><h2 id="sources">Sources</h2><ol className="sources">{order.map((k) => { const p = sourcePages[t.sources[k]!]!; return <li key={k} id={`source-${k}`}><a href={p.url} rel="noopener">{p.title}, Wikipedia</a>, version {p.rev}, checked {partDate(p.checked)}</li>; })}</ol><p className="note">Facts come from these pages and the references they cite. The wording is our own.</p></section>
      </> : <section className="prose" aria-labelledby="what"><h2 id="what">What we know</h2><p>{s.name} is in {where(s)}.{s.clubs.length ? ` It is the home of ${s.clubs.join(' and ')}.` : ''}{s.opened ? ` It opened in ${s.opened}.` : ''}{s.capacity ? ` It holds about ${s.capacity.toLocaleString('en-GB')} people.` : ' We have no reliable capacity for it.'}</p>
        <p className="note">Facts from <a href={`https://www.wikidata.org/wiki/${s.qid}`}>Wikidata</a>{s.wiki ? <>. Read more on <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(s.wiki.replace(/ /g, '_'))}`}>Wikipedia</a></> : null}.</p></section>}
        <section aria-labelledby="near"><h2 id="near">Nearest grounds</h2><div className="cards">{near.map(({ x, km }) => <Go key={x.id} href={`/stadium/${x.id}`}><h3>{x.name}</h3><p><Flag src={flagOf(x.country)} />{where(x)}<br />{km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-GB')} km away</p></Go>)}</div></section>
      </div></div></main><Foot /></>);
}
