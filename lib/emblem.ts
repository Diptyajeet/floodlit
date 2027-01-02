import flags from '@/data/flags.json';
/** What we draw for a club: a plain shield in its colours with its initials. Never the club's real crest, which is a trademark. */
export interface ClubMark { name: string; colours?: string[] }
/** Who plays at a ground. `team` says how sure we are that it is a national-team ground. */
export interface GroundMark { clubs: ClubMark[]; country: string; flag: string | null; team: 'home' | 'used' | null }
export const flagOf = (country: string | undefined): string | null => { const k = country ? (flags as Record<string, string>)[country] : undefined; return k ? `/flags/${k}.svg` : null; };

export const SHIELD = 'M4 3h32v23c0 10-8 15.5-16 19.5C12 41.5 4 36 4 26z', CHIEF = 'M4 3h32v8H4z';
const SKIP = /^(FC|CF|SC|AC|AFC|CD|UD|SV|TSV|TSG|RB|ES|AJ|OFI|RAAL|WSG|de|da|do|of|the|la|and|&|\d+)$/i;
/** Arsenal is ARS, Manchester United is MU, AC Milan is ACM, PSV Eindhoven is PSV. */
export function initials(name: string): string {
  const all = name.normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').split(/[\s-]+/).filter(Boolean), own = all.find((w) => /^[A-Z]{3}$/.test(w) && !SKIP.test(w)); if (own) return own;
  if (all.length === 2 && /^[A-Z]{2}$/.test(all[0]!) && all[0] !== 'FC' && all[0] !== 'SC') return `${all[0]}${all[1]![0]}`.toUpperCase();
  const words = all.filter((w) => !SKIP.test(w)), use = words.length ? words : all; return (use.length > 1 ? use.slice(0, 3).map((w) => w[0]).join('') : (use[0] ?? '').slice(0, 3)).toUpperCase();
}
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
/** Sources often list pure screen colours. This calms them a little, and keeps greens from looking like lime. */
export function calm(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number], top = Math.max(r, g, b), low = Math.min(r, g, b), full = top ? (top - low) / top : 0;
  const k = full < 0.5 ? 1 : g === top && r < g * 0.6 && b < g * 0.8 ? Math.min(1, 150 / top) : Math.min(1, 0.87 + 0.13 * (1 - full)), grey = (top + low) / 2, f = full < 0.5 ? 0 : 0.08;
  return `#${[r, g, b].map((v) => Math.round((v + (grey - v) * f) * k).toString(16).padStart(2, '0')).join('')}`;
}
/** Colours of the shield. The letters take the second colour when it can be read, otherwise black or white. */
export function paintOf(colours?: string[]): { field: string; chief: string; ink: string; known: boolean } {
  const [a, b] = (colours ?? []).map(calm); if (!a) return { field: '#3a4f48', chief: '#5b746b', ink: '#eef1ea', known: false };
  const plain = contrast('#ffffff', a) >= contrast('#0c1512', a) ? '#ffffff' : '#0c1512'; return { field: a, chief: b && b !== a ? b : plain, ink: b && contrast(a, b) >= 4.5 ? b : plain, known: true };
}
