import { CHIEF, initials, paintOf, SHIELD, type ClubMark, type GroundMark } from '@/lib/emblem';
/** A shield in the club's colours. Decoration: the name always stands beside it. `mini` leaves out the letters. */
export function Badge({ name, colours, mini = false }: ClubMark & { mini?: boolean }) {
  const p = paintOf(colours), t = initials(name);
  return <svg className={mini ? 'badge mini' : 'badge'} viewBox="2 1 36 46" aria-hidden="true" data-known={p.known || undefined}><path d={SHIELD} fill={p.field} /><path d={CHIEF} fill={p.chief} /><path d={SHIELD} fill="none" stroke="rgb(255 255 255 / .5)" strokeWidth="1.4" />{mini ? null : <text x="20" y="30" textAnchor="middle" fontSize={t.length > 2 ? 15.5 : 18} fill={p.ink}>{t}</text>}</svg>;
}
/** A national flag. The country's name always stands beside it, so it has no text of its own. */
export function Flag({ src }: { src: string | null | undefined }) {
  // eslint-disable-next-line @next/next/no-img-element -- small local drawings need no image service
  return src ? <img className="flag" src={src} alt="" width={24} height={18} loading="lazy" decoding="async" /> : null;
}
export const teamLine = (m: GroundMark) => (m.team === 'home' ? `${m.country} national team` : m.team === 'used' ? `Used by the ${m.country} national team` : m.country);
/** Everyone who plays at a ground, with names. */
export function Emblems({ mark }: { mark: GroundMark }) {
  return <ul className="emblems">{mark.clubs.map((c) => <li key={c.name}><Badge {...c} /><span>{c.name}</span></li>)}{mark.flag ? <li><Flag src={mark.flag} /><span>{teamLine(mark)}</span></li> : null}</ul>;
}
