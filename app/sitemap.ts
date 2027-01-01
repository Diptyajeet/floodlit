import type { MetadataRoute } from 'next';
import { storyIds } from '@/lib/stories';
import { site } from '@/site.config';
export default function sitemap(): MetadataRoute.Sitemap { return ['', '/matches', '/stadiums', '/world-cups', '/derbies', '/extremes', '/play', '/my-club', '/visited', '/how-it-works', '/about', ...storyIds().map((id) => `/stadium/${id}`)].map((p) => ({ url: `${site.url}${p}` })); }
