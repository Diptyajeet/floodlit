import type { Metadata } from 'next';
import { Foot } from '@/components/ui/Foot';
import { CHECKED } from '@/lib/providers/file';
import { partDate } from '@/lib/football/time';
import { site } from '@/site.config';
export const metadata: Metadata = { title: 'About and credits', description: 'Who made Floodlit, where its facts and pictures come from, and what it stores.', alternates: { canonical: '/about' } };
const L = ({ h, children }: { h: string; children: React.ReactNode }) => <a href={h} rel="noopener">{children}</a>;
export default function Page() {
  return <><main className="page" id="main"><h1>About {site.name}</h1><p className="intro">Football is always being played somewhere. {site.name} shows where. It was made by {site.credit}, it earns no money, and it has no link with any club, league or federation.</p>
    <section className="prose" aria-labelledby="facts"><h2 id="facts">Where the facts come from</h2><ul>
      <li>Fixtures and results: <L h="https://github.com/openfootball">openfootball</L>, public domain, checked on {partDate(CHECKED.openfootball)}. The Indian Super League list was put together by hand and checked on {partDate(CHECKED.isl)}.</li>
      <li>Live scores, when they are switched on: football data provided by the <L h="https://www.football-data.org/">Football-Data.org</L> API.</li>
      <li>Stadium names, places and sizes: <L h="https://www.wikidata.org/">Wikidata</L>, public domain. Nearest towns: <L h="https://www.geonames.org/">GeoNames</L>, <L h="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</L>. Coastlines for checking places: <L h="https://www.naturalearthdata.com/">Natural Earth</L>, public domain.</li>
      <li>Stories, derbies, records and World Cups: facts from the <L h="https://en.wikipedia.org/">Wikipedia</L> pages listed under each one, written in our own words. Wikipedia’s text is shared under <L h="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</L>.</li></ul></section>
    <section className="prose" aria-labelledby="pictures"><h2 id="pictures">Pictures and maps</h2><ul><li>The Earth by day and by night: NASA Earth Observatory, Blue Marble and Black Marble. Mountains: GEBCO data, pictured by NASA.</li><li>The clouds: VIIRS pictures of 19 September 2026. We acknowledge the use of imagery provided by services from NASA’s Global Imagery Browse Services (GIBS), part of NASA’s Earth Science Data and Information System (ESDIS).</li><li>Close-up map: <L h="https://openfreemap.org/">OpenFreeMap</L>, © <L h="https://www.openmaptiles.org/">OpenMapTiles</L>, data from <L h="https://www.openstreetmap.org/copyright">OpenStreetMap</L> contributors.</li><li>Stadium drawings, 3D views and sounds are made by the site itself. There are no club crests or photographs.</li><li>We draw no borders. Country names follow our sources and take no side.</li></ul></section>
    <section className="prose" aria-labelledby="tools"><h2 id="tools">Made with</h2><p>Next.js, React, MapLibre GL, Three.js and Zod, all open source. The typefaces are Barlow Condensed and Inter, under the SIL Open Font License.</p></section>
    <section className="prose" aria-labelledby="privacy"><h2 id="privacy">Privacy</h2><p>No accounts, no cookies, no trackers. Your club, your visited grounds, your guesses and your settings are kept in your own browser. Clearing its data removes them. When you zoom in, your browser asks OpenFreeMap for map pieces, so that service can see your internet address.</p></section></main><Foot /></>;
}
