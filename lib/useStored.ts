'use client';
import { useCallback, useEffect, useState } from 'react';
/** A value kept only in this browser. Returns null until it has been read, and keeps every part of the page in step. */
export function useStored<T>(key: string, empty: T): [T, (v: T) => void, boolean] {
  const [v, setV] = useState<T>(empty), [ready, setReady] = useState(false);
  useEffect(() => {
    const read = () => { try { const s = localStorage.getItem(key); setV(s === null ? empty : (JSON.parse(s) as T)); } catch { setV(empty); } setReady(true); };
    read(); const on = (e: Event) => { if (!(e instanceof StorageEvent) || e.key === key || e.key === null) read(); };
    window.addEventListener('storage', on); window.addEventListener(`stored:${key}`, on); return () => { window.removeEventListener('storage', on); window.removeEventListener(`stored:${key}`, on); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = useCallback((n: T) => { setV(n); try { if (n === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(n)); } catch { /* private browsing: it lasts until the page closes */ } window.dispatchEvent(new Event(`stored:${key}`)); }, [key]);
  return [v, save, ready];
}
export const CLUB_KEY = 'floodlit.club', VISITED_KEY = 'floodlit.visited';
/** Stadium id to the day it was added, or an empty text when the day is not known. */
export type Visited = Record<string, { n: string; c: string; k: string; at: [number, number]; d: string }>;
