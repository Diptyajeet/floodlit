import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
import { Nav } from '@/components/ui/Nav';
import { site } from '@/site.config';
export const metadata: Metadata = { metadataBase: new URL(site.url), title: { default: `${site.name}: ${site.tagline.toLowerCase()}`, template: `%s | ${site.name}` }, description: 'See where in the world football is being played today. Stadiums light up when they have a match, on a globe with real day and night.' };
export const viewport: Viewport = { themeColor: '#07110e', width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Nav />{children}</body></html>;
}
