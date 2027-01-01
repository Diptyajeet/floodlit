import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import pages from '@/data/story-sources.json';
/** Every claim ends with the keys of its sources. A claim without one cannot be built. */
const keys = z.string().regex(/^[a-z][a-z0-9]*( [a-z][a-z0-9]*)*$/);
const text = z.string().min(3), claim = z.tuple([text, keys]);
export const storySchema = z.strictObject({
  line: claim, opened: claim, capacity: z.tuple([z.number().int().positive(), text, keys]), surface: claim.optional(), names: z.array(claim).optional(), home: claim,
  story: z.array(claim).min(2), nights: z.array(z.tuple([z.string().regex(/^\d{4}(-\d\d){0,2}$/), text, text, keys])).min(3).max(6), records: z.array(z.tuple([text, z.string().min(1), text, keys])).min(1),
  fans: z.array(claim).optional(), hard: z.array(claim).optional(), future: z.array(claim).optional(), visit: z.url({ protocol: /^https$/ }).optional(),
  shape: z.strictObject({ tiers: z.number().int().min(1).max(4), roof: z.enum(['full', 'sides', 'main', 'none', 'closing']), form: z.enum(['bowl', 'box', 'oval', 'horseshoe']), track: z.boolean(), s: keys }),
  sources: z.record(z.string(), z.string()),
}).superRefine((s, c) => {
  const used = new Set<string>(); const add = (k: string) => k.split(' ').forEach((x) => used.add(x));
  for (const x of [s.line, s.opened, s.surface, s.home, ...(s.names ?? []), ...s.story, ...(s.fans ?? []), ...(s.hard ?? []), ...(s.future ?? [])]) if (x) add(x[1]);
  add(s.capacity[2]); s.nights.forEach((n) => add(n[3])); s.records.forEach((r) => add(r[3])); add(s.shape.s);
  for (const k of used) if (!s.sources[k]) c.addIssue(`Source "${k}" is used but not listed`);
  for (const [k, page] of Object.entries(s.sources)) { if (!used.has(k)) c.addIssue(`Source "${k}" is never used`); if (!(page in pages)) c.addIssue(`No saved record of the page "${page}"`); }
  if (!/\d{4}/.test(s.capacity[1])) c.addIssue('The capacity needs a date');
  for (const r of s.records) if (/attendance|crowd/i.test(r[0]) && !/\d{4}/.test(r[2])) c.addIssue(`"${r[0]}" needs a date`);
});
export type Story = z.infer<typeof storySchema>;
export interface PageRecord { title: string; url: string; rev: number; checked: string }
export const sourcePages = pages as Record<string, PageRecord>;
const dir = path.join(process.cwd(), 'data', 'flagships');
export const storyIds = () => fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
export function story(id: string): Story | null {
  const f = path.join(dir, `${id}.json`); if (!/^[a-z0-9-]+$/.test(id) || !fs.existsSync(f)) return null;
  const r = storySchema.safeParse(JSON.parse(fs.readFileSync(f, 'utf8'))); if (!r.success) throw new Error(`data/flagships/${id}.json: ${z.prettifyError(r.error)}`); return r.data;
}
