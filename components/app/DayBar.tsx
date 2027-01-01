'use client';
import { useEffect, useMemo, useRef } from 'react';
import { addDays, clock, longDate, zonedToUtc } from '@/lib/football/time';

interface Props { day: string; today: string; counts: Record<string, number>; at: number; tz: string; isNow: boolean; playing: boolean; replay: boolean; lastDay: string; span?: [number, number]; onDay(d: string): void; onTime(t: number): void; onNow(): void; onPlay(): void }
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function DayBar({ day, today, counts, at, tz, isNow, playing, replay, lastDay, span, onDay, onTime, onNow, onPlay }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const days = useMemo(() => Array.from({ length: 38 }, (_, i) => addDays(today, i - 7)), [today]);
  useEffect(() => {
    const s = strip.current, el = s?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (!s || !el) return;
    s.scrollTo({ left: el.offsetLeft - s.clientWidth / 2 + el.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [day]);
  const start = span?.[0] ?? zonedToUtc(day, '00:00', tz).getTime(), end = span?.[1] ?? zonedToUtc(addDays(day, 1), '00:00', tz).getTime(), most = Math.max(1, ...Object.values(counts));
  const move = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault();
    const n = (e.target as HTMLElement).closest('button')?.[d > 0 ? 'nextElementSibling' : 'previousElementSibling'] as HTMLElement | null; n?.focus(); n?.click();
  };
  return (
    <section className="daybar" aria-label="Day and time">
      <div className="time">
        <button type="button" className="play" onClick={onPlay} aria-label={playing ? 'Pause' : replay ? 'Play the replay' : 'Play this day in 60 seconds'}><svg viewBox="0 0 20 20" aria-hidden="true">{playing ? <path d="M5 3h4v14H5zM11 3h4v14h-4z" /> : <path d="M5 2.5v15l12-7.5z" />}</svg></button>
        <label className="slide"><span className="sr">Time of day</span><input type="range" min={0} max={Math.round((end - start) / 60000) - 1} step={5} value={Math.max(0, Math.min((end - start) / 60000, Math.round((at - start) / 60000)))} aria-valuetext={clock(at, tz)} onChange={(e) => onTime(start + Number(e.target.value) * 60000)} /></label>
        <output className="clock">{clock(at, tz)}</output>
        <button type="button" className="now" onClick={onNow} disabled={isNow && !replay}>Now</button>
        {replay ? null : <label className="pick"><span className="sr">Go to a date</span><input type="date" value={day} min="2026-08-01" max={lastDay} onChange={(e) => { if (/^\d{4}-\d\d-\d\d$/.test(e.target.value)) onDay(e.target.value); }} /></label>}
      </div>
      {replay ? null : <div className="strip" ref={strip} role="group" aria-label="Choose a day" onKeyDown={move}>{days.map((d) => {
        const n = counts[d] ?? 0, w = new Date(`${d}T12:00:00Z`);
        return <button type="button" key={d} aria-pressed={d === day} tabIndex={d === day || (!days.includes(day) && d === today) ? 0 : -1} data-today={d === today || undefined} onClick={() => onDay(d)}>
          <span>{d === today ? 'Today' : WEEK[w.getUTCDay()]}</span><b>{w.getUTCDate()}</b><em className="sr">{`, ${longDate(d)}, ${n} ${n === 1 ? 'match' : 'matches'}`}</em><i style={{ width: `${n ? 12 + 88 * Math.sqrt(n / most) : 0}%` }} /></button>; })}</div>}
    </section>);
}
