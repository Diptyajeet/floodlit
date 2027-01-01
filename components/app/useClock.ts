'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
/** The real time, and an optional chosen time that can also be played. */
export function useClock(initial: number | null) {
  const [real, setReal] = useState(0);
  const [chosen, setChosen] = useState<number | null>(initial);
  const [play, setPlay] = useState<{ until: number; rate: number } | null>(null);
  const ref = useRef(chosen); ref.current = chosen;
  useEffect(() => { setReal(Date.now()); const t = setInterval(() => setReal(Date.now()), 5000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!play) return; let id = 0, last = performance.now(), shown = 0;
    const step = (t: number) => {
      const at = (ref.current ?? Date.now()) + Math.min(t - last, 250) * play.rate; last = t;
      if (at >= play.until) { setChosen(play.until); setPlay(null); return; }
      ref.current = at; if (t - shown > 45) { shown = t; setChosen(at); } id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [play]);
  const choose = useCallback((t: number | null) => { setPlay(null); setChosen(t); }, []);
  const start = useCallback((from: number, until: number, seconds: number) => { ref.current = from; setChosen(from); setPlay({ until, rate: (until - from) / (seconds * 1000) }); }, []);
  const stop = useCallback(() => setPlay(null), []);
  return { real, chosen, at: chosen ?? real, playing: !!play, choose, start, stop };
}
