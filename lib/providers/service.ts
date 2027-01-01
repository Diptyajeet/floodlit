import { addDays } from '../football/time';
import type { Match } from '../football/types';
import { placing } from '../data';
import { Budget } from './budget';
import { CHECKED, fileMatches } from './file';
import { COMPETITIONS, footballDataClient, mapMatch, type Placing } from './football-data';
import { ProviderError, type Feed, type FeedMeta, type ProviderState } from './types';

export const PLANS = { free: { perMinute: 10, delayed: true }, livescores: { perMinute: 20, delayed: false } } as const;
const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const CODE = Object.fromEntries(Object.entries(COMPETITIONS).map(([code, c]) => [c.id, code]));

interface Entry { at: number; matches: Match[]; unplaced: number; from: string; to: string }
export interface ServiceOptions { key?: string | undefined; plan?: keyof typeof PLANS; now?: () => number; fetcher?: typeof fetch; place?: Placing }

/** One upstream question serves every visitor: answers are shared, kept when the provider fails, and metered. */
export function createService({ key, plan = 'free', now = Date.now, fetcher, place = placing }: ServiceOptions) {
  const limits = PLANS[plan];
  const budget = new Budget(limits.perMinute, now);
  const client = key ? footballDataClient({ key, budget, ...(fetcher ? { fetcher } : {}) }) : null;
  const store = new Map<string, Entry>(), running = new Map<string, Promise<Entry | null>>();
  const tables = new Map<string, { at: number; positions: Map<string, number> }>();
  let state: ProviderState = key ? 'ok' : 'no-key', retryAt = 0, lastOk: number | null = null;

  const today = () => new Date(now()).toISOString().slice(0, 10);

  function fail(e: unknown) {
    // Our own brake is not a fault: the next visit simply tries again.
    if (e instanceof ProviderError && e.message === 'own budget') return;
    state = e instanceof ProviderError ? e.state : 'down';
    retryAt = now() + (state === 'bad-key' ? 15 * MIN : MIN);
  }

  async function load(from: string, to: string, ttl: number): Promise<Entry | null> {
    const id = `${from}|${to}`, old = store.get(id) ?? null;
    if (!client || (old && now() - old.at < ttl) || now() < retryAt) return old;
    const busy = running.get(id); if (busy) return busy;
    const job = (async () => {
      try {
        const answer = await client.matches(from, addDays(to, 1));
        const seen = new Date(now()).toISOString(), positions = new Map([...tables.values()].flatMap((t) => [...t.positions]));
        let unplaced = 0; const before = new Map(old?.matches.map((m) => [m.id, m])), matches: Match[] = [];
        for (const a of answer.matches) {
          const m = mapMatch(a, place, seen, positions); if (!m) { unplaced++; continue; }
          const p = before.get(m.id), total = (x?: Match) => (x?.score ? x.score.home + x.score.away : null), was = total(p), is = total(m);
          if (was !== null && is !== null && is > was) m.goalAt = seen; else if (p?.goalAt && is === was) m.goalAt = p.goalAt;
          matches.push(m);
        }
        const entry = { at: now(), matches, unplaced, from, to }; store.set(id, entry); state = 'ok'; lastOk = now(); return entry;
      } catch (e) { fail(e); return old; } finally { running.delete(id); }
    })();
    running.set(id, job); return job;
  }

  /** At most one league table per request, and only for leagues playing today. */
  async function refreshTable(matches: Match[]) {
    if (!client || now() < retryAt) return;
    const day = today(), codes = [...new Set(matches.filter((m) => m.date === day).map((m) => CODE[m.competition.id]).filter((c): c is string => !!c))];
    const due = codes.find((c) => now() - (tables.get(c)?.at ?? -Infinity) > 6 * HOUR); if (!due) return;
    try { tables.set(due, { at: now(), positions: await client.standings(due) }); }
    catch (e) { if (e instanceof ProviderError && e.state === 'rate-limited') return; tables.set(due, { at: now(), positions: new Map() }); }
  }

  const inPlay = (ms: Match[]) => ms.some((m) => m.kickoff && now() - Date.parse(m.kickoff) > -5 * MIN && now() - Date.parse(m.kickoff) < 150 * MIN && m.status !== 'finished' && m.status !== 'postponed' && m.status !== 'cancelled');

  function liveTtl(): number {
    const d = today(), e = store.get(`${addDays(d, -1)}|${addDays(d, 1)}`);
    return e && inPlay(e.matches) ? 60 * SEC : 15 * MIN;
  }

  const meta = (unplaced = 0): FeedMeta => ({ provider: client ? 'football-data' : 'none', state, updatedAt: lastOk ? new Date(lastOk).toISOString() : null, delayed: limits.delayed, unplaced, fixturesCheckedOn: CHECKED });

  /** Yesterday to tomorrow, as fresh as the budget allows. */
  async function live(): Promise<Feed & { ttl: number }> {
    const d = today(), e = await load(addDays(d, -1), addDays(d, 1), liveTtl());
    if (e) await refreshTable(e.matches);
    return { matches: e?.matches ?? [], meta: meta(e?.unplaced), ttl: client ? liveTtl() / 1000 : 900 };
  }

  /** All matches in a range: provider data where we have it, fixture files for the rest. */
  async function fixtures(from: string, to: string): Promise<Feed> {
    const got: Entry[] = [], d = today();
    if (client) {
      // Fixed ten-day blocks, so every visitor asks for the same ones.
      const block = (x: string) => { const n = Math.floor(Date.parse(`${x}T00:00:00Z`) / 86_400_000 / 10) * 10; return new Date(n * 86_400_000).toISOString().slice(0, 10); };
      for (let b = block(from); b <= to; b = addDays(b, 10)) { const end = addDays(b, 9); const e = await load(b, end, b <= d && d <= end ? 15 * MIN : 6 * HOUR); if (e) got.push(e); }
    }
    const provided = (date: string) => got.some((e) => e.from <= date && date <= e.to);
    const mapped = new Set(got.flatMap((e) => e.matches.map((m) => m.competition.id)));
    const files = fileMatches(from, to).filter((m) => !(mapped.has(m.competition.id) && provided(m.date)));
    const fromProvider = got.flatMap((e) => e.matches).filter((m) => m.date >= from && m.date <= to);
    return { matches: [...fromProvider, ...files], meta: meta(got.reduce((n, e) => n + e.unplaced, 0)) };
  }
  return { live, fixtures, budget };
}

let shared: ReturnType<typeof createService> | undefined;
export function service() {
  return (shared ??= createService({ key: process.env.FOOTBALL_DATA_KEY?.trim() || undefined, plan: process.env.FOOTBALL_DATA_PLAN === 'livescores' ? 'livescores' : 'free' }));
}
