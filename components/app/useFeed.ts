'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addDays, dayKey } from '@/lib/football/time';
import type { Match } from '@/lib/football/types';
import { replayAt, type Recording } from '@/lib/providers/replay';
import type { Feed, FeedMeta } from '@/lib/providers/types';

export type Mode = 'real' | 'replay';
const LIVE_EVERY = 60_000;

/** Matches around today, kept fresh while something is due or in play. Days further away load when asked for. */
export function useFeed(mode: Mode, day: string, realNow: number, at: number) {
  const [blocks, setBlocks] = useState<Record<string, Match[]>>({});
  const [live, setLive] = useState<Match[]>([]);
  const [meta, setMeta] = useState<FeedMeta | null>(null);
  const [failed, setFailed] = useState(false);
  const [recording, setRecording] = useState<Recording | null>(null);
  const asked = useRef(new Set<string>());
  const today = dayKey(realNow, 'UTC');
  const first = useRef(today).current;
  const range = day >= addDays(first, -7) && day <= addDays(first, 30) ? [addDays(first, -8), addDays(first, 31)] : [addDays(day, -2), addDays(day, 2)];
  const key = range.join('|');

  const load = useCallback(async (k: string) => {
    if (asked.current.has(k)) return; asked.current.add(k);
    const [from, to] = k.split('|');
    try {
      const r = await fetch(`/api/fixtures?from=${from}&to=${to}`); if (!r.ok) throw new Error(String(r.status));
      const f = (await r.json()) as Feed; setBlocks((b) => ({ ...b, [k]: f.matches })); setMeta((m) => m ?? f.meta); setFailed(false);
    } catch { asked.current.delete(k); setFailed(true); }
  }, []);
  useEffect(() => { if (mode === 'real') void load(key); }, [mode, key, load]);
  useEffect(() => { if (!failed || mode !== 'real') return; const t = setTimeout(() => void load(key), 20_000); return () => clearTimeout(t); }, [failed, key, load, mode]);

  useEffect(() => {
    if (mode !== 'replay' || recording) return;
    let on = true; void fetch('/data/replay.json').then((r) => r.json()).then((r: Recording) => { if (on) setRecording(r); }).catch(() => setFailed(true)); return () => { on = false; };
  }, [mode, recording]);

  const due = useMemo(() => (blocks[key] ?? []).some((m) => m.hasLiveData && m.kickoff && Date.parse(m.kickoff) - realNow < 5 * 60_000 && realNow - Date.parse(m.kickoff) < 180 * 60_000), [blocks, key, realNow]);
  const hasLive = meta?.provider === 'football-data';
  useEffect(() => {
    if (mode !== 'real' || !hasLive) return;
    let stop = false;
    const ask = async () => { if (document.hidden || stop) return; try { const r = await fetch('/api/live'); if (!r.ok) return; const f = (await r.json()) as Feed; if (!stop) { setLive(f.matches); setMeta(f.meta); } } catch { /* the last answer stays, and shows its age */ } };
    void ask(); const t = due ? setInterval(ask, LIVE_EVERY) : undefined; const seen = () => void ask(); document.addEventListener('visibilitychange', seen);
    return () => { stop = true; clearInterval(t); document.removeEventListener('visibilitychange', seen); };
  }, [mode, hasLive, due]);

  const real = useMemo(() => { const fresh = new Map(live.map((m) => [m.id, m])); return (blocks[key] ?? []).map((m) => fresh.get(m.id) ?? m); }, [blocks, key, live]);
  const second = Math.floor(at / 1000);
  const replay = useMemo(() => (recording ? replayAt(recording, new Date(second * 1000)) : []), [recording, second]);
  return { matches: mode === 'replay' ? replay : real, loaded: mode === 'replay' ? !!recording : !!blocks[key], meta, failed, recording };
}
