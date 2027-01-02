// A stadium built from facts: capacity, tiers, roof, outline and track. An illustration, not a replica.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHIEF, initials, paintOf, SHIELD, type ClubMark, type GroundMark } from '@/lib/emblem';
import type { Shape } from './Plan';

export interface Stadium { scene: T.Scene; night(v: boolean): void; renderer: T.WebGLRenderer; outline(k: number, d: number): [number, number]; a0: number; b0: number; depth: number; flat: number; rings: { d0: number; y0: number; d1: number; y1: number }[]; top: [number, number]; roofTop: number; radius: number; seats: Record<'main' | 'goal' | 'top' | 'side' | 'centre', [[number, number, number], [number, number, number]]>; destroy(): void }
export interface StadiumOptions { capacity: number; shape: Shape; colours?: string[]; /** Who plays here: shown on the screens and on flags around the roof. */ mark?: GroundMark; /** Fewer people and softer shadows, for phones. */ light?: boolean }

const TAU = Math.PI * 2, SEG = 192;
/** A rounded rectangle between a box and an oval, at an angle. */
const sp = (a: number, n: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)]; };
const dice = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat = false, colour = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h);
  const t = new T.CanvasTexture(c); if (colour) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 12; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
/** The pitch with a margin of 4 m, mown in stripes, with worn grass where the goalkeepers stand. */
const grassTexture = () => paint(2260, 1520, (g, w, h) => {
  const k = 20, m = 4, r = dice(11);
  g.fillStyle = '#35702f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? 'rgba(20,60,18,.34)' : 'rgba(128,176,82,.16)'; g.fillRect((m + (i * 105) / 18) * k, m * k, (105 / 18) * k + 1, 68 * k); }
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(10,40,10,.10)' : 'rgba(160,200,110,.06)'; g.fillRect(m * k, (m + (i * 68) / 9) * k, 105 * k, (68 / 9) * k + 1); }
  for (let i = 0; i < 52000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(12,38,10,.16)' : 'rgba(170,205,120,.12)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 4); }
  for (const x of [m + 3.5, m + 101.5]) { const q = g.createRadialGradient(x * k, 38 * k, 0, x * k, 38 * k, 4.6 * k); q.addColorStop(0, 'rgba(140,122,70,.34)'); q.addColorStop(1, 'rgba(140,122,70,0)'); g.fillStyle = q; g.fillRect((x - 5) * k, 32 * k, 10 * k, 12 * k); }
  g.translate(m * k, m * k); g.strokeStyle = 'rgba(246,248,242,.94)'; g.fillStyle = 'rgba(246,248,242,.94)'; g.lineWidth = 2.6;
  const box = (x: number, y: number, a: number, b: number) => g.strokeRect(x * k, y * k, a * k, b * k), arc = (x: number, y: number, q: number, a: number, b: number) => { g.beginPath(); g.arc(x * k, y * k, q * k, a, b); g.stroke(); }, dot = (x: number) => { g.beginPath(); g.arc(x * k, 34 * k, 4, 0, 7); g.fill(); };
  box(0, 0, 105, 68); g.beginPath(); g.moveTo(52.5 * k, 0); g.lineTo(52.5 * k, 68 * k); g.stroke(); arc(52.5, 34, 9.15, 0, TAU); dot(52.5);
  for (const x of [0, 88.5]) box(x, 13.84, 16.5, 40.32); for (const x of [0, 99.5]) box(x, 24.84, 5.5, 18.32);
  arc(11, 34, 9.15, -0.926, 0.926); arc(94, 34, 9.15, Math.PI - 0.926, Math.PI + 0.926); dot(11); dot(94);
  arc(0, 0, 1, 0, Math.PI / 2); arc(105, 0, 1, Math.PI / 2, Math.PI); arc(105, 68, 1, Math.PI, Math.PI * 1.5); arc(0, 68, 1, Math.PI * 1.5, TAU);
});
/** One block of seats, 14 m wide, with a stairway. Lower half of the picture: the step people walk on. Upper half: the backs of the seats. */
const seatTexture = (main: string, second: string) => paint(1024, 128, (g, w) => {
  const n = 28, s = w / n, r = dice(5);
  g.fillStyle = '#8b8f8d'; g.fillRect(0, 64, w, 64); g.fillStyle = '#6f7472'; g.fillRect(0, 0, w, 64);
  for (let i = 0; i < n; i++) {
    if (i < 2) { g.fillStyle = '#c9ccc6'; g.fillRect(i * s, 0, s, 128); g.fillStyle = 'rgba(40,46,44,.35)'; g.fillRect(i * s, 62, s, 4); g.fillStyle = '#d9c04a'; g.fillRect(i * s, 124, s, 4); continue; }
    g.fillStyle = r() < 0.93 ? main : second; g.globalAlpha = 0.86 + r() * 0.14; g.fillRect(i * s + 3, 6, s - 6, 50); g.fillRect(i * s + 4, 70, s - 8, 34); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(i * s + 3, 6, s - 6, 5); g.fillStyle = 'rgba(0,0,0,.30)'; g.fillRect(i * s + 4, 100, s - 8, 5);
  }
}, true);
/** Outside wall: tall glass at the bottom, ribbed metal above, with warm light behind the glass at night. */
const facadeTexture = (lit: boolean) => paint(1024, 1024, (g, w) => {
  const r = dice(23), q = g.createLinearGradient(0, 0, 0, 560);
  if (lit) { g.fillStyle = '#04060a'; g.fillRect(0, 0, w, 1024); } else { q.addColorStop(0, '#dfe3e4'); q.addColorStop(1, '#bcc3c6'); g.fillStyle = q; g.fillRect(0, 0, w, 560); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(30,40,48,.20)'; g.fillRect(x, 0, 5, 560); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 5, 0, 3, 560); } g.fillStyle = '#8d9699'; g.fillRect(0, 560, w, 464); }
  if (lit) { g.fillStyle = 'rgba(255,214,150,.85)'; g.fillRect(0, 548, w, 7); }
  for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { const X = x * 128 + 6, Y = 578 + y * 224, glass = g.createLinearGradient(0, Y, 0, Y + 206), k = r(); if (lit) { const a = 0.45 + k * 0.5; glass.addColorStop(0, `rgba(255,226,172,${a})`); glass.addColorStop(1, `rgba(214,150,84,${a * 0.6})`); } else { glass.addColorStop(0, `rgb(${120 + k * 30},${150 + k * 28},${172 + k * 24})`); glass.addColorStop(1, '#33444f'); } g.fillStyle = glass; g.fillRect(X, Y, 116, 206); g.fillStyle = lit ? '#04060a' : '#5d686d'; g.fillRect(X + 57, Y, 3, 206); }
}, true);
/** Roof sheets with standing seams, a little dirty towards the gutter. */
const roofTexture = () => paint(512, 512, (g, w, h) => { const r = dice(3); g.fillStyle = '#f2f4f4'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = `rgba(70,84,92,${0.03 + r() * 0.08})`; g.fillRect(x, 0, 32, h); g.fillStyle = 'rgba(40,52,60,.34)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 3, 0, 2, h); } const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(60,70,74,0)'); q.addColorStop(1, 'rgba(60,70,74,.22)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, true);
/** The land around: grass, a ring road, approach roads and car parks with cars in them. */
const landTexture = (a: number, b: number) => paint(2048, 2048, (g, w) => {
  const r = dice(31), k = w / 1100, c = w / 2; g.fillStyle = '#64744a'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 500; i++) { const x = r() * w, y = r() * w, q = 30 + r() * 120, t = g.createRadialGradient(x, y, 0, x, y, q); t.addColorStop(0, r() < 0.5 ? 'rgba(54,70,38,.28)' : 'rgba(140,146,96,.18)'); t.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = t; g.fillRect(x - q, y - q, q * 2, q * 2); }
  const road = (draw: () => void) => { for (const [s, l] of [['#a5a69c', 19], ['#4d5255', 14], ['#d8d6c4', 0.5]] as const) { g.strokeStyle = s; g.lineWidth = l * k; g.setLineDash(l < 1 ? [3 * k, 5 * k] : []); g.beginPath(); draw(); g.stroke(); } g.setLineDash([]); };
  for (const [x, y, n, m] of [[-a - 190, -b - 20, 7, 24], [a + 62, -b - 60, 7, 26], [-70, b + 74, 6, 42], [-90, -b - 190, 6, 50]] as const) { g.fillStyle = '#5b6063'; g.fillRect(c + (x - 4) * k, c + (y - 4) * k, (m * 2.7 + 8) * k, (n * 17 + 4) * k); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const e of [0, 5.4]) { g.fillStyle = 'rgba(235,235,225,.6)'; g.fillRect(c + (x + j * 2.7) * k, c + (y + i * 17 + e) * k, 0.3 * k, 4.8 * k); if (r() < 0.8) { g.fillStyle = ['#e9ebec', '#22272b', '#8b9297', '#a23b34', '#2f4f7c', '#c9cdd0', '#50575c'][Math.floor(r() * 7)]!; g.fillRect(c + (x + j * 2.7 + 0.5) * k, c + (y + i * 17 + e + 0.4) * k, 1.9 * k, 4 * k); } } }
  road(() => g.ellipse(c, c, (a + 52) * k, (b + 52) * k, 0, 0, TAU)); road(() => { g.moveTo(c - (a + 52) * k, c); g.lineTo(0, c - 120 * k); }); road(() => { g.moveTo(c + (a + 52) * k, c); g.lineTo(w, c + 90 * k); }); road(() => { g.moveTo(c, c - (b + 52) * k); g.lineTo(c + 60 * k, 0); });
});
const boardTexture = () => paint(2048, 64, (g, w, h) => { g.fillStyle = '#07110e'; g.fillRect(0, 0, w, h); g.font = '600 44px "Barlow Condensed", Arial Narrow, sans-serif'; g.textBaseline = 'middle'; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff0c9' : '#7fe0a8'; g.fillText('FLOODLIT', i * 256 + 44, h / 2 + 2); } }, true);
const screenTexture = () => paint(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#0d2a20'); q.addColorStop(1, '#07110e'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff0c9'; g.lineWidth = 8; g.beginPath(); g.ellipse(w / 2, 175, 120, 78, 0, 0, TAU); g.moveTo(w / 2, 97); g.lineTo(w / 2, 253); g.stroke(); g.fillStyle = '#fff0c9'; for (const [x, y] of [[-150, -85], [150, -85], [-150, 85], [150, 85]] as const) { g.beginPath(); g.arc(w / 2 + x, 175 + y, 22, 0, TAU); g.fill(); } g.font = '700 140px "Barlow Condensed", Arial Narrow, sans-serif'; g.textAlign = 'center'; g.fillText('FLOODLIT', w / 2, 420); });
/** The club's shield, drawn with the same lines as on the page. */
function drawBadge(g: CanvasRenderingContext2D, c: ClubMark, x: number, y: number, h: number) {
  const p = paintOf(c.colours), t = initials(c.name), k = h / 46; g.save(); g.translate(x - 20 * k, y - 24 * k); g.scale(k, k); const s = new Path2D(SHIELD); g.fillStyle = p.field; g.fill(s); g.fillStyle = p.chief; g.fill(new Path2D(CHIEF)); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.3; g.stroke(s);
  g.fillStyle = p.ink; g.font = `700 ${t.length > 2 ? 15.5 : 18}px "Barlow Condensed", Arial Narrow, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, 20, 30); g.restore();
}
/** A name on one or two lines, as large as it fits. */
function drawName(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, big: number) {
  const words = name.split(' '), half = Math.ceil(words.length / 2), lines = name.length > 11 && words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [name]; let size = big; g.textAlign = 'left'; g.textBaseline = 'middle';
  const font = () => { g.font = `700 ${size}px "Barlow Condensed", Arial Narrow, sans-serif`; }; font(); while (size > 40 && lines.some((l) => g.measureText(l).width > w)) { size -= 6; font(); } lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * size * 1.02));
}
/** The big screen with the home side. */
const sideTexture = (c: ClubMark | null, flag: HTMLImageElement | null, country: string) => paint(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#12251f'); q.addColorStop(1, '#060d0b'); g.fillStyle = q; g.fillRect(0, 0, w, h); if (c) drawBadge(g, c, 215, h / 2, 400); else if (flag) g.drawImage(flag, 50, 128, 342, 256); g.fillStyle = '#fff6df'; drawName(g, c?.name ?? country, c ? 420 : 440, h / 2, c ? 570 : 540, 170); });
const clubFlag = (c: ClubMark) => paint(480, 320, (g, w, h) => { const p = paintOf(c.colours); g.fillStyle = p.field; g.fillRect(0, 0, w, h); g.fillStyle = p.chief; g.fillRect(0, 0, w, 44); g.fillRect(0, h - 44, w, 44); drawBadge(g, c, w / 2, h / 2, 236); });
const nationFlag = (flag: HTMLImageElement) => paint(480, 360, (g, w, h) => g.drawImage(flag, 0, 0, w, h));
/** Cloth in a light wind, fixed to its pole on the left. */
const cloth3 = (w: number, h: number) => { const g = new T.PlaneGeometry(w, h, 14, 4), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5; p.setZ(i, Math.sin(u * 7.2 + p.getY(i) * 0.22) * 0.62 * u); p.setY(i, p.getY(i) - u * u * h * 0.1); } g.translate(w / 2, 0, 0); g.computeVertexNormals(); return g; };
/** A picture from our own site, or nothing if it cannot be had. */
const picture = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(), t = setTimeout(() => ok(null), 4000), end = (x: HTMLImageElement | null) => { clearTimeout(t); ok(x); }; i.onload = () => end(i); i.onerror = () => end(null); i.src = src; });
const glowTexture = () => paint(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,248,226,.75)'); q.addColorStop(0.4, 'rgba(255,238,196,.18)'); q.addColorStop(1, 'rgba(255,232,180,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });

/** Paving outside the gates, in world metres: one picture covers 12 m. */
const pavingTexture = () => { const t = paint(512, 512, (g, w) => { const r = dice(41); g.fillStyle = '#a5a49b'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,72,70' : '220,218,206'},${r() * 0.16})`; g.fillRect(x * 64, y * 64, 62, 62); } g.fillStyle = 'rgba(90,92,88,.5)'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, w); }, true); t.repeat.set(1 / 12, 1 / 12); return t; };
/** A tree top with an uneven outline. */
const bush = () => { const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.17 * Math.sin(x * 6.3 + y * 3.1) * Math.cos(z * 5.7 - y * 4.3); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
/** Collects many strips that share a material, so that the whole bowl is drawn in a few calls. */
class Mesh {
  p: number[] = []; n: number[] = []; uv: number[] = []; ix: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], ua: number, ub: number, v0: number, v1: number) { // a,b along the ring at the start; c,d at the end
    const i = this.p.length / 3, e = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], f = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!]; if (Math.hypot(...e) < 1e-6) { e[0] = d[0]! - c[0]!; e[1] = d[1]! - c[1]!; e[2] = d[2]! - c[2]!; }
    let x = e[1]! * f[2]! - e[2]! * f[1]!, y = e[2]! * f[0]! - e[0]! * f[2]!, z = e[0]! * f[1]! - e[1]! * f[0]!; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    this.p.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) this.n.push(x, y, z); this.uv.push(ua, v0, ub, v0, ua, v1, ub, v1); this.ix.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.ix); return g; }
}

/** A short rest, so that scrolling and buttons keep working while the stadium is built. */
const rest = () => new Promise<void>((ok) => setTimeout(ok));

export async function buildStadium(renderer: T.WebGLRenderer, o: StadiumOptions): Promise<Stadium> {
  const { capacity, shape } = o, rnd = dice(Math.round(capacity) + 17);
  const n = { bowl: 3.2, box: 7, oval: 2.15, horseshoe: 2.4 }[shape.form], gap = shape.track ? 24 : 8, depth = 11 + Math.sqrt(capacity) * 0.15;
  const a0 = 54 + gap, b0 = 35.5 + gap * (shape.track ? 0.95 : 1), flat = shape.form === 'horseshoe' ? 34 + gap : Infinity;
  const scene = new T.Scene(), bin: { dispose(): void }[] = [], keep = <X extends { dispose(): void }>(x: X) => { bin.push(x); return x; };
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputColorSpace = T.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;

  /* ---- outline: points at equal steps along the middle of the stand, so straight sides and corners get equal care ---- */
  const fine = 4000, angle: number[] = []; { const run = [0]; let q = [a0 + depth / 2, 0]; for (let i = 1; i <= fine; i++) { const [c, s] = sp((i / fine) * TAU, n), p = [c * (a0 + depth / 2), s * (b0 + depth / 2)]; run.push(run[i - 1]! + Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!)); q = p; } let j = 0; for (let k = 0; k <= SEG; k++) { const want = (run[fine]! * k) / SEG; while (j < fine && run[j + 1]! < want) j++; const f = (want - run[j]!) / Math.max(1e-9, (run[j + 1] ?? want) - run[j]!); angle.push(((j + Math.min(1, f)) / fine) * TAU); } angle[SEG] = TAU; }
  // Between two points the outline is a straight piece, exactly as it is drawn, so seats stay evenly spaced on long straight sides.
  const point = (i: number, d: number): [number, number] => { const [c, s] = sp(angle[i]!, n); return [c * (a0 + d), Math.min(s * (b0 + d * 0.94), flat + d * 0.12)]; };
  const at = (k: number, d: number): [number, number] => { const i = ((k % SEG) + SEG) % SEG, l = Math.floor(i), f = i - l, p = point(l, d); if (!f) return p; const q = point(l + 1, d); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
  const around = (() => { let r = 0; for (let k = 0; k < SEG; k++) { const p = at(k, depth / 2), q = at(k + 1, depth / 2); r += Math.hypot(p[0] - q[0], p[1] - q[1]); } return r; })(), blocks = Math.round(around / 14), pts = new Map<number, [number, number][]>();
  const ring = (d: number) => { let r = pts.get(d); if (!r) { r = Array.from({ length: SEG + 1 }, (_, k) => at(k, d)); pts.set(d, r); } return r; };
  /** A band between two rings. `part` leaves out pieces of the ring; `rep` is how often a picture repeats around it. */
  const band = (m: Mesh, d0: number, y0: number, d1: number, y1: number, rep: number, v0 = 0, v1 = 1, part?: (k: number) => boolean) => { const a = ring(d0), b = ring(d1); for (let k = 0; k < SEG; k++) { if (part && !part(k)) continue; m.quad([a[k]![0], y0, a[k]![1]], [a[k + 1]![0], y0, a[k + 1]![1]], [b[k]![0], y1, b[k]![1]], [b[k + 1]![0], y1, b[k + 1]![1]], (k / SEG) * rep, ((k + 1) / SEG) * rep, v0, v1); } };
  const add = (g: T.BufferGeometry, m: T.Material, cast = true, take = true) => { const x = new T.Mesh(keep(g), m); x.castShadow = cast; x.receiveShadow = take; scene.add(x); return x; };
  const std = (p: T.MeshStandardMaterialParameters) => keep(new T.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: T.DoubleSide, ...p }));

  const nation = o.mark?.flag ? await picture(o.mark.flag) : null, sides = o.mark?.clubs ?? [];
  await rest();
  /* ---- materials ---- */
  const main = o.colours?.[0] ?? '#3f6f8f', second = o.colours?.[1] ?? '#e8ebe6', dim = (c: string, k: number) => { const x = new T.Color(c), h = { h: 0, s: 0, l: 0 }; x.getHSL(h); return `#${new T.Color().setHSL(h.h, h.s * 0.72, Math.max(0.16, Math.min(0.72, h.l * k))).getHexString()}`; };
  const concrete = std({ color: '#a9aeab' }), steel = std({ color: '#dfe4e6', roughness: 0.45, metalness: 0.55 }), darkSteel = std({ color: '#4b5457', roughness: 0.6, metalness: 0.5 });
  const seats = std({ map: keep(seatTexture(dim(main, 0.92), dim(second, 0.92))), roughness: 0.72 });
  const night = { facade: keep(facadeTexture(true)) }, facade = std({ map: keep(facadeTexture(false)), emissiveMap: night.facade, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.35, metalness: 0.25 });
  const roofMat = std({ color: '#dfe5e6', map: keep(roofTexture()), roughness: 0.5, metalness: 0.25 }), clear = std({ color: '#bcd3dc', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false }), skinMat = std({ color: '#f5f7f5', roughness: 0.7, transparent: true, opacity: 0.62 });
  const board = std({ map: keep(boardTexture()), emissiveMap: null, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.5 }); board.emissiveMap = board.map;
  // Two clubs at one ground get a screen each.
  const pictures = sides.length ? sides.slice(0, 2).map((c) => keep(sideTexture(c, null, ''))) : [keep(nation ? sideTexture(null, nation, o.mark!.country) : screenTexture())], screens = pictures.map((map) => std({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.4 }));
  const lampMat = keep(new T.MeshBasicMaterial({ color: '#fff6dd' }));

  await rest();
  /* ---- ground ---- */
  const flatMesh = (g: T.BufferGeometry, m: T.Material, y: number) => { const x = add(g, m, false); x.rotation.x = -Math.PI / 2; x.position.y = y; return x; };
  const pitchMap = keep(grassTexture()); flatMesh(new T.PlaneGeometry(113, 76), std({ map: pitchMap, roughness: 0.96 }), 0.03);
  flatMesh(new T.PlaneGeometry(1100, 1100), std({ map: keep(landTexture(a0 + depth, b0 + depth)), roughness: 1 }), -0.24); flatMesh(new T.RingGeometry(540, 2600, 64), std({ color: '#64744a', roughness: 1 }), -0.5);
  const oval = (da: number, e: number, segs = 120) => Array.from({ length: segs + 1 }, (_, i) => { const [c, s] = sp((i / segs) * TAU, e); return new T.Vector2(c * (a0 + da), Math.max(-Math.min(Infinity, flat + 200), s * (b0 + da))); });
  const inner = new T.Shape(oval(0.4, n)); flatMesh(new T.ShapeGeometry(inner), std({ color: shape.track ? '#476a3a' : '#3d6f37' }), -0.02);
  if (shape.track) { const t = new T.Shape(oval(-1.5, 2.6)); t.holes.push(new T.Path(oval(-11.3, 2.6))); flatMesh(new T.ShapeGeometry(t), std({ color: '#a4472f', roughness: 0.95 }), 0.0); const lines = new Mesh(); for (let l = 0; l <= 8; l++) { const p = oval(-1.5 - l * 1.22, 2.6, 160), q = oval(-1.62 - l * 1.22, 2.6, 160); for (let i = 0; i < 160; i++) lines.quad([p[i]!.x, 0.03, p[i]!.y], [p[i + 1]!.x, 0.03, p[i + 1]!.y], [q[i]!.x, 0.03, q[i]!.y], [q[i + 1]!.x, 0.03, q[i + 1]!.y], 0, 1, 0, 1); } add(lines.build(), std({ color: '#f1ece2' }), false); }
  const plaza = new T.Shape(oval(depth + 34, 2.4)); flatMesh(new T.ShapeGeometry(plaza), std({ map: keep(pavingTexture()), roughness: 0.92 }), -0.16);

  await rest();
  /* ---- terraces: every row is a real step ---- */
  const bowl = new Mesh(), walls = new Mesh(), rings: Stadium['rings'] = [], step = depth / shape.tiers, rows: { d: number; y: number }[] = []; let d = 0, y = 1.15;
  band(walls, 0, -0.1, 0, y, 1);
  for (let k = 0; k < shape.tiers; k++) {
    const slope = 0.42 + k * 0.17, count = Math.max(6, Math.round((step * 0.94) / 0.86)), run = (step * 0.94) / count, lift = run * slope, d0 = d, y0 = y;
    for (let i = 0; i < count; i++) { band(bowl, d, y, d, y + lift, blocks, 0.5, 1); y += lift; band(bowl, d, y, d + run, y, blocks, 0.5, 0); rows.push({ d: d + run * 0.55, y }); d += run; }
    rings.push({ d0, y0, d1: d, y1: y });
    if (k < shape.tiers - 1) { band(walls, d, y, d, y + 3.2, 1); const back = d - step * 0.17; band(walls, d, y + 3.2, back, y + 3.2, 1); band(walls, back, y + 2.3, back, y + 4.3, 1); d = back; y += 3.3; }
  }
  const dTop = d, yTop = y; band(walls, dTop, yTop, dTop, yTop + 1.3, 1); band(walls, dTop, yTop, dTop + 4, yTop, 1);
  add(bowl.build(), seats); add(walls.build(), concrete);

  await rest();
  /* ---- outside ---- */
  const skin = new Mesh(), lean = 1.2, hWall = Math.max(8, yTop + 1.2); band(skin, dTop + 4 + lean, hWall, dTop + 4, 4.6, Math.round(blocks * 0.75), 1, 0); add(skin.build(), facade);
  const base = new Mesh(); band(base, dTop + 2.5, 4.6, dTop + 2.5, -0.2, 1); band(base, dTop + 2.5, 4.6, dTop + 4, 4.6, 1); band(base, dTop + 1, hWall + 0.4, dTop + 4 + lean, hWall, 1); add(base.build(), concrete);
  const look = new T.Object3D(), many = (g: T.BufferGeometry, m: T.Material, list: { p: [number, number, number]; to?: [number, number, number]; s?: [number, number, number]; up?: boolean }[], cast = true) => { if (!list.length) return null; const x = new T.InstancedMesh(keep(g), m, list.length); list.forEach((e, i) => { look.position.set(...e.p); look.rotation.set(0, 0, 0); if (e.to) look.lookAt(...e.to); look.scale.set(...(e.s ?? [1, 1, 1])); look.updateMatrix(); x.setMatrixAt(i, look.matrix); }); x.castShadow = cast; x.receiveShadow = true; scene.add(x); bin.push(x); return x; };
  const every = (count: number) => Array.from({ length: count }, (_, i) => (i / count) * SEG);
  many(new T.BoxGeometry(0.34, hWall + 0.2, 1.1), steel, every(Math.round(blocks * 1.5)).map((k) => { const [x, z] = at(k, dTop + 4 + lean + 0.1); return { p: [x, hWall / 2, z], to: [x * 3, hWall / 2, z * 3] }; }));

  await rest();
  /* ---- roof ---- */
  const full = shape.roof === 'full' || shape.roof === 'closing', some = shape.roof === 'sides' || shape.roof === 'main', lampAt: [number, number, number][] = [], yr = yTop + 8.5;
  const overSide = (k: number) => { const [x, z] = at(k, depth / 2), long = Math.abs(x) < (a0 + depth * 0.5) * 0.78 && Math.abs(z) > b0 * 0.55; return long && (shape.roof === 'sides' || z < 0); };
  if (full || some) {
    const part = some ? overSide : undefined, lip = dTop - depth * (full ? (shape.roof === 'closing' ? 0.9 : 0.72) : 0.66), high = full ? 3.4 : 2.2, top = new Mesh(), rim = new Mesh(), edge = new Mesh(), n2 = 7, lift = (t: number) => yr + high * Math.sin(t * Math.PI * 0.62) - 1.3 * t * t;
    for (let i = 0; i < n2; i++) { const t0 = i / n2, t1 = (i + 1) / n2, q = (t: number) => dTop + 6 + (lip - dTop - 6) * t; band(i < n2 - 2 ? top : rim, q(t1), lift(t1), q(t0), lift(t0), blocks, t1, t0, part); }
    band(edge, lip, lift(1) - 1.1, lip, lift(1) + 0.25, 1, 0, 1, part); band(edge, dTop + 6, yr - 1.2, dTop + 6, yr + 0.15, 1, 0, 1, part); add(top.build(), roofMat); add(rim.build(), clear, false); add(edge.build(), steel);
    const ribs = every(Math.round(blocks * 1.5)).filter((k) => !part || (part(Math.floor(k)) && part(Math.floor(k + 1) % SEG))), beams: { p: [number, number, number]; to: [number, number, number]; s: [number, number, number] }[] = [], posts: typeof beams = [];
    for (const k of ribs) { const q = (t: number): [number, number, number] => { const [x, z] = at(k, dTop + 6 + (lip - dTop - 6) * t); return [x, lift(t), z]; }; for (let i = 0; i < 4; i++) { const u = q(i / 4), v = q((i + 1) / 4); beams.push({ p: [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.75, (u[2] + v[2]) / 2], to: [v[0], v[1] - 0.75, v[2]], s: [0.34, 0.9 - i * 0.16, Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2])] }); } const [x, z] = at(k, dTop + 3.4); posts.push({ p: [x, (yTop + yr) / 2, z], to: [x * 3, (yTop + yr) / 2, z * 3], s: [0.5, yr - yTop + 1.5, 0.5] }); const [xm, zm] = at(k, lip + 0.9); lampAt.push([xm, lift(1) - 1.0, zm]); }
    if (full) { const ringAt = lift(0.55) + 3.6, crown: typeof beams = [], rod = (u: [number, number, number], v: [number, number, number], w: number) => crown.push({ p: [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2], to: v, s: [w, w, Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2])] }); const of = (k: number, t: number, h: number): [number, number, number] => { const [x, z] = at(k, dTop + 6 + (lip - dTop - 6) * t); return [x, h, z]; };
      ribs.forEach((k, i) => { const nx = ribs[(i + 1) % ribs.length]!, mid = of(k, 0.55, ringAt); rod(mid, of(nx, 0.55, ringAt), 0.42); rod(of(k, 0.04, lift(0.04)), mid, 0.24); rod(mid, of(k, 0.97, lift(0.97)), 0.2); rod(of(k, 0.55, lift(0.55)), mid, 0.26); }); many(new T.BoxGeometry(1, 1, 1), steel, crown); }
    many(new T.BoxGeometry(1, 1, 1), darkSteel, beams); many(new T.BoxGeometry(1, 1, 1), steel, posts);
    if (shape.roof === 'closing') for (const s of [-1, 1]) { const w = (a0 + lip) * 0.5, m = add(new T.BoxGeometry(w, 0.7, (b0 + lip * 0.94) * 1.7), skinMat); m.position.set(s * (a0 + lip - w * 0.34), lift(1) + 2.2, 0); }
  }
  /* ---- masts, where there is no roof to hang lamps from ---- */
  const beams: T.SpotLight[] = [], glowAt: [number, number, number, number][] = [], reach = Math.min(1, flat / b0);
  const masts: { p: [number, number, number]; to: [number, number, number]; s: [number, number, number] }[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const k = SEG * (sx > 0 ? (sz > 0 ? 0.125 : 0.875) : sz > 0 ? 0.375 : 0.625), p = at(k, dTop + 9), x = p[0], z = sz > 0 && reach < 1 ? Math.min(p[1], flat + 16) : p[1], h = yTop + (full ? 12 : 27);
    if (!full) { masts.push({ p: [x, h / 2, z], to: [x, h / 2, z + 1], s: [1, h, 1] }); const head = new T.Group(); head.position.set(x, h + 3.4, z); head.lookAt(0, 4, 0); scene.add(head); const frame = new T.Mesh(keep(new T.BoxGeometry(11, 7.4, 0.5)), darkSteel); head.add(frame); const bulbs = new T.InstancedMesh(keep(new T.CircleGeometry(0.62, 12)), lampMat, 28); for (let i = 0; i < 28; i++) { look.position.set(((i % 7) - 3) * 1.5, (Math.floor(i / 7) - 1.5) * 1.65, 0.3); look.rotation.set(0, 0, 0); look.scale.set(1, 1, 1); look.updateMatrix(); bulbs.setMatrixAt(i, look.matrix); } bin.push(bulbs); head.add(bulbs); glowAt.push([x, h + 3.4, z, 46]); }
    const b = new T.SpotLight('#fff3da', 0, a0 * 3.4, 1.05, 0.8, 0), under = at(k, dTop - depth * 0.62); if (full) b.position.set(under[0], yr - 0.5, under[1]); else b.position.set(x * 0.94, h + 2, z * 0.94); b.target.position.set(sx * 16, 0, sz * 6); scene.add(b, b.target); beams.push(b);
  }
  many(new T.CylinderGeometry(0.45, 1.05, 1, 10), darkSteel, masts);
  if (full) { many(new T.BoxGeometry(2.6, 0.45, 0.8), lampMat, lampAt.map(([x, yy, z]) => ({ p: [x, yy, z] as [number, number, number], to: [0, yy, 0] as [number, number, number] })), false); lampAt.forEach(([x, yy, z]) => glowAt.push([x, yy, z, 9])); }

  await rest();
  /* ---- at the side of the pitch ---- */
  const white = std({ color: '#f7f8f4', roughness: 0.4 }), net = keep(new T.MeshBasicMaterial({ color: '#e9eeea', wireframe: true, transparent: true, opacity: 0.2 }));
  for (const s of [-1, 1]) {
    for (const z of [-3.66, 3.66]) { const p = add(new T.CylinderGeometry(0.06, 0.06, 2.44, 10), white); p.position.set(s * 52.5, 1.22, z); } const bar = add(new T.CylinderGeometry(0.06, 0.06, 7.44, 10), white); bar.rotation.x = Math.PI / 2; bar.position.set(s * 52.5, 2.44, 0);
    const m = add(new T.BoxGeometry(2, 2.4, 7.3, 8, 10, 30), net, false, false); m.position.set(s * 53.55, 1.2, 0);
    for (const z of [-34, 34]) { const p = add(new T.CylinderGeometry(0.025, 0.025, 1.5, 6), white); p.position.set(s * 52.5, 0.75, z); const f = add(new T.PlaneGeometry(0.45, 0.32), std({ color: '#ff5c33' })); f.position.set(s * 52.5 + 0.23, 1.33, z); }
  }
  const boards = (w: number, x: number, z: number, turn: number) => { const g = new T.BoxGeometry(w, 0.95, 0.16), uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (w / 46)); const m = add(g, board); m.position.set(x, 0.5, z); m.rotation.y = turn; };
  boards(100, 0, -38.6, 0); boards(66, -57.6, 0, Math.PI / 2); boards(66, 57.6, 0, -Math.PI / 2); if (flat > 40) { boards(42, -28, 38.6, Math.PI); boards(42, 28, 38.6, Math.PI); }
  for (const x of [-13, 13]) { const z = Math.min(b0 - 2.2, 41), g = add(new T.CylinderGeometry(1.5, 1.5, 9, 18, 1, true, Math.PI * 0.5, Math.PI * 0.62), std({ color: '#cfe0e6', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.55 })); g.rotation.z = Math.PI / 2; g.position.set(x, 0.35, z); const b = add(new T.BoxGeometry(8.6, 0.45, 0.6), std({ color: dim(main, 0.9) })); b.position.set(x, 0.45, z + 0.5); }
  for (const s of [-1, 1]) { const [x] = at(s > 0 ? 0 : SEG / 2, dTop + 1), h = full ? yr - 3.5 : yTop + 7.5, m = add(new T.BoxGeometry(0.8, 8, 16), [darkSteel, darkSteel, darkSteel, darkSteel, darkSteel, darkSteel] as unknown as T.Material); (m as T.Mesh).material = darkSteel; m.position.set(x, h, 0); const f = add(new T.PlaneGeometry(15.2, 7.4), screens[s > 0 ? 0 : screens.length - 1]!, false, false); f.position.set(x - s * 0.45, h, 0); f.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; if (!full) for (const z of [-6, 6]) { const p = add(new T.BoxGeometry(0.5, h - yTop, 0.5), darkSteel); p.position.set(x, (h + yTop) / 2 - 2, z); } }

  /* ---- flags around the top: the clubs and the country in turn ---- */
  const flags = [...sides.slice(0, 3).map((c) => keep(clubFlag(c))), ...(nation ? [keep(nationFlag(nation))] : [])].map((map) => std({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.12, roughness: 0.85 }));
  if (flags.length) { const sheet = keep(cloth3(10.5, 7)), foot = Math.max(8, yTop + 1.2), tip = (full || some ? yr : yTop) + 15, count = flags.length === 3 ? 18 : 16, spots = every(count).map((k) => at(k + SEG / count / 2, dTop + 6.6)); many(new T.CylinderGeometry(0.16, 0.26, 1, 8), steel, spots.map(([x, z]) => ({ p: [x, (foot + tip) / 2, z] as [number, number, number], s: [1, tip - foot, 1] as [number, number, number] }))); spots.forEach(([x, z], i) => { const m = new T.Mesh(sheet, flags[i % flags.length]!); m.position.set(x, tip - 3.8, z); m.rotation.y = 0.5 + Math.sin(i * 2.4) * 0.12; m.castShadow = true; scene.add(m); }); }

  await rest();
  /* ---- people: simple shapes far away, rounded ones near the places where a visitor sits ---- */
  const low = rings[0]!, topRow = rings.at(-1)!, lowSeat = (f: number): [number, number] => { const row = rows[Math.round((rows.filter((r) => r.d < low.d1).length - 1) * f)]!; return [row.d, row.y]; }, mainAt = lowSeat(0.6), goalAt = lowSeat(0.5), high = rows.at(-3)!, highAt = at(SEG * 0.63, high.d);
  const seatsAt: Stadium['seats'] = { main: [[0.2, mainAt[1] + 1.35, -(b0 + mainAt[0] * 0.94)], [0, 0, 8]], goal: [[a0 + goalAt[0], goalAt[1] + 1.35, 0.2], [0, 0, 0]], top: [[highAt[0], topRow.y1 + 1, highAt[1]], [10, 0, 6]], side: [[-20, 1.65, -36.3], [18, 1.2, 6]], centre: [[0, 1.7, 0], [a0, low.y1 * 0.9, -b0 * 0.35]] };
  const places: { x: number; y: number; z: number; turn: number }[] = [], budget = o.light ? 14000 : 46000, slots = Math.round(around / 0.52), share = Math.min(0.93, budget / (rows.length * slots)), eyes = [seatsAt.main[0], seatsAt.goal[0], seatsAt.top[0]], close: typeof places = [];
  let seen = 0; for (const row of rows) { if (!(++seen % 6)) await rest(); const offset = rnd(); for (let i = 0; i < slots; i++) { const full = rnd(), k = ((i + offset) / slots) * SEG, u = ((k / SEG) * blocks) % 1; if (u < 0.085 || full > 0.93) continue; const p = at(k, row.d), dist = Math.min(...eyes.map((e) => Math.hypot(e[0] - p[0], e[2] - p[1], (e[1] - row.y - 1.3) * 1.5))), near = dist < 15; if (!near && full > share) continue; if (dist < 1.5) continue; const q = at(k + 0.25, row.d); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-4) continue; (near ? close : places).push({ x: p[0], y: row.y, z: p[1], turn: Math.atan2(-p[0] * b0 * b0, -p[1] * a0 * a0) }); } }
  const body = new T.BufferGeometry(); body.setAttribute('position', new T.Float32BufferAttribute([-0.24, 0.02, 0.2, 0.24, 0.02, 0.2, -0.21, 0.86, -0.02, 0.21, 0.86, -0.02, -0.21, 0.86, -0.02, 0.21, 0.86, -0.02, -0.2, 0.3, -0.26, 0.2, 0.3, -0.26], 3)); body.setAttribute('normal', new T.Float32BufferAttribute([0, 0.5, 0.86, 0, 0.5, 0.86, 0, 0.7, 0.7, 0, 0.7, 0.7, 0, 0.7, -0.7, 0, 0.7, -0.7, 0, 0.3, -0.95, 0, 0.3, -0.95], 3)); body.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
  const head = new T.OctahedronGeometry(0.135, 0); head.scale(1, 1.25, 1); head.translate(0, 1.03, 0);
  const put = (g: T.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
  const torso = new T.CapsuleGeometry(0.17, 0.3, 4, 12); torso.scale(1.25, 1, 0.78); const fineBody = mergeGeometries([put(torso, 0, 0.5, -0.03), ...[-1, 1].flatMap((e) => [put(new T.CapsuleGeometry(0.058, 0.26, 3, 8), e * 0.245, 0.56, 0.02, -0.25, e * 0.14), put(new T.CapsuleGeometry(0.05, 0.2, 3, 8), e * 0.2, 0.38, 0.15, 1.25)])])!;
  const fineHead = mergeGeometries([put(new T.SphereGeometry(0.108, 14, 12).scale(0.92, 1.18, 1) as T.BufferGeometry, 0, 1.0, 0), put(new T.CylinderGeometry(0.05, 0.06, 0.12, 8), 0, 0.86, -0.01)])!, hair = new T.SphereGeometry(0.115, 14, 10, 0, TAU, 0, Math.PI * 0.6); hair.scale(0.95, 1.17, 1.02); hair.rotateX(-0.5); hair.translate(0, 1.006, -0.006);
  const cloth = keep(new T.MeshLambertMaterial({ side: T.DoubleSide })), face = keep(new T.MeshLambertMaterial()), soft = (c: string) => { const x = new T.Color(c), h = { h: 0, s: 0, l: 0 }; x.getHSL(h, T.SRGBColorSpace); return x.setHSL(h.h, h.s * 0.62, Math.max(0.1, Math.min(0.8, h.l * 0.86)), T.SRGBColorSpace); };
  const shirts = [main, main, main, second, second, '#1f2529', '#39424a', '#6d767c', '#c8ccc8', '#8a3b34', '#2d4c6e', '#b79a63'].map(soft), skins = ['#f0c8a4', '#d9a679', '#b27a50', '#8a5836', '#5d3a25'].map((c) => new T.Color(c)), locks = ['#17120f', '#2a1c14', '#4b3322', '#6b4c2e', '#1d1613', '#0e0d0d'].map((c) => new T.Color(c)), tone = new T.Color();
  const crowd = async (list: typeof places, parts: [T.BufferGeometry, T.Material, (i: number) => T.Color][], stand: number) => { if (!list.length) return; const ms = parts.map(([g, m]) => new T.InstancedMesh(keep(g), m, list.length)); for (let i = 0; i < list.length; i++) { if (!(i % 3000)) await rest(); const p = list[i]!; look.position.set(p.x, p.y, p.z); look.rotation.set(0, p.turn + (rnd() - 0.5) * 0.5, 0); const s = 0.92 + rnd() * 0.16; look.scale.set(s, s * (rnd() < stand ? 1.35 : 1), s); look.updateMatrix(); ms.forEach((m, j) => { m.setMatrixAt(i, look.matrix); m.setColorAt(i, parts[j]![2](i)); }); } ms.forEach((m) => { m.receiveShadow = true; scene.add(m); bin.push(m); }); };
  const pick = (from: T.Color[]) => () => from[Math.floor(rnd() * from.length)]!, shirt = () => tone.copy(pick(shirts)()).multiplyScalar(0.72 + rnd() * 0.36);
  await crowd(places, [[body, cloth, shirt], [head, face, pick(skins)]], 0.12); await crowd(close, [[fineBody, cloth, shirt], [fineHead, face, pick(skins)], [hair, face, pick(locks)]], 0);

  await rest();
  /* ---- trees and lamp posts around ---- */
  const trees: { p: [number, number, number]; s: [number, number, number] }[] = [], trunks: typeof trees = []; for (let i = 0; i < (o.light ? 130 : 320); i++) { const a = rnd() * TAU, r = 1 + (62 + rnd() ** 1.5 * 250) / (a0 + depth), x = Math.cos(a) * (a0 + depth) * r, z = Math.sin(a) * (b0 + depth + 12) * r, h = 5 + rnd() * 6; trees.push({ p: [x, h * 0.78, z], s: [h * 0.42, h * 0.5, h * 0.42] }); trunks.push({ p: [x, h * 0.2, z], s: [0.3, h * 0.5, 0.3] }); }
  const leaves = many(bush(), std({ color: '#ffffff', roughness: 1, side: T.FrontSide, flatShading: true }), trees); leaves && trees.forEach((_, i) => leaves.setColorAt(i, tone.setHSL(0.25 + rnd() * 0.07, 0.26 + rnd() * 0.14, 0.13 + rnd() * 0.08))); many(new T.CylinderGeometry(1, 1.2, 1, 6), std({ color: '#5a4634' }), trunks);

  const posts2 = every(o.light ? 16 : 26).flatMap((k) => [at(k, depth + 20)]), pools = new T.Group(); many(new T.CylinderGeometry(0.1, 0.16, 7, 6), darkSteel, posts2.map(([x, z]) => ({ p: [x, 3.4, z] as [number, number, number] })));
  { const pool = new T.InstancedMesh(keep(new T.PlaneGeometry(30, 30)), keep(new T.MeshBasicMaterial({ map: keep(glowTexture()), color: '#8a5f2c', blending: T.AdditiveBlending, transparent: true, depthWrite: false })), posts2.length); posts2.forEach(([x, z], i) => { look.position.set(x, 0.05, z); look.rotation.set(-Math.PI / 2, 0, 0); look.scale.set(1, 1, 1); look.updateMatrix(); pool.setMatrixAt(i, look.matrix); glowAt.push([x, 7, z, 5]); }); bin.push(pool); pools.add(pool); scene.add(pools); }

  await rest();
  /* ---- light ---- */
  const radius = a0 + dTop + 10, hemi = new T.HemisphereLight('#cfe3f7', '#4f5a45', 1), sun = new T.DirectionalLight('#fff0d6', 1); sun.position.set(-radius * 0.85, radius * 1.05, radius * 0.72); sun.castShadow = true; sun.shadow.mapSize.setScalar(o.light ? 1024 : 2048); const c = sun.shadow.camera; c.left = -radius * 1.15; c.right = radius * 1.15; c.top = radius; c.bottom = -radius; c.near = 10; c.far = radius * 3.6; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; scene.add(hemi, sun);
  const sky = new T.Mesh(keep(new T.SphereGeometry(3800, 32, 16)), keep(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { s: { value: sun.position.clone().normalize() } }, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 p; uniform vec3 s;
    float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ vec3 d = normalize(p); float y = max(d.y, 0.0), g = max(dot(d, s), 0.0); vec3 c = mix(vec3(0.765, 0.84, 0.895), vec3(0.20, 0.42, 0.72), pow(y, 0.5)); vec2 q = d.xz / (y + 0.16) * 1.7; float f = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { f += a * n(q); q = q * 2.1 + 3.7; a *= 0.5; }
      c = mix(c, vec3(0.95, 0.965, 0.98), smoothstep(0.50, 0.78, f) * 0.85 * smoothstep(0.02, 0.2, y)); c += vec3(1.0, 0.9, 0.7) * (pow(g, 12.0) * 0.12 + pow(g, 900.0)); gl_FragColor = vec4(c, 1.0); }` }))); scene.add(sky);
  const starGeo = new T.BufferGeometry(), sp3: number[] = []; for (let i = 0; i < 900; i++) { const a = rnd() * TAU, e = Math.asin(rnd() * 0.97 + 0.03); sp3.push(Math.cos(a) * Math.cos(e) * 1700, Math.sin(e) * 1700, Math.sin(a) * Math.cos(e) * 1700); } starGeo.setAttribute('position', new T.Float32BufferAttribute(sp3, 3)); const stars = new T.Points(keep(starGeo), keep(new T.PointsMaterial({ color: '#dfe8ff', size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.7, fog: false }))); scene.add(stars);
  const glowMat = keep(new T.SpriteMaterial({ map: keep(glowTexture()), color: '#fff2d2', blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })), glows = new T.Group(); for (const [x, yy, z, s] of glowAt) { const g = new T.Sprite(glowMat); g.position.set(x, yy, z); g.scale.setScalar(s); glows.add(g); } scene.add(glows);
  const pm = new T.PMREMGenerator(renderer), envs: (T.WebGLRenderTarget | null)[] = [null, null], room = (dark: boolean) => { const i = Number(dark); if (!envs[i]) { const s = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(50, 24, 12), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(dark ? '#0a1222' : '#3f78b8') }, b: { value: new T.Color(dark ? '#1a2434' : '#cfdfec') }, g: { value: new T.Color(dark ? '#0b0f0d' : '#5d6654') } }, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 p; uniform vec3 a, b, g; void main(){ gl_FragColor = vec4(p.y > 0.0 ? mix(b, a, pow(p.y, 0.55)) : mix(b, g, min(1.0, -p.y * 9.0)), 1.0); }' })); s.add(dome); envs[i] = pm.fromScene(s, 0.02); dome.geometry.dispose(); (dome.material as T.Material).dispose(); } return envs[i]!.texture; };
  const setNight = (v: boolean) => {
    scene.environment = room(v); scene.environmentIntensity = v ? 0.55 : 0.5; sky.visible = !v; stars.visible = v; glows.visible = pools.visible = v; scene.background = new T.Color(v ? '#0a1322' : '#b9d0e2'); scene.fog = new T.Fog(v ? '#0e1828' : '#c3d5e3', radius * 3.2, radius * 9);
    hemi.intensity = v ? 0.55 : 0.95; hemi.color.set(v ? '#8fa6c8' : '#cfe3f7'); sun.intensity = v ? 0.35 : 3.1; sun.color.set(v ? '#9fb6e0' : '#fff0d6'); beams.forEach((b) => { b.intensity = v ? 1.25 : 0; }); lampMat.color.set(v ? '#fffaf0' : '#dfe4e0'); facade.emissiveIntensity = v ? 1.15 : 0; board.emissiveIntensity = v ? 1.1 : 0.3; screens.forEach((x) => { x.emissiveIntensity = v ? 1.2 : 0.7; }); flags.forEach((x) => { x.emissiveIntensity = v ? 0.55 : 0.12; }); skinMat.emissive.set('#000'); renderer.toneMappingExposure = v ? 1.05 : 0.62; renderer.shadowMap.needsUpdate = true;
  };
  return { scene, renderer, night: setNight, outline: at, a0, b0, depth, flat, rings, top: [dTop, yTop], roofTop: full || some ? yr + 4 : yTop + 30, radius, seats: seatsAt, destroy: () => { bin.forEach((x) => x.dispose()); envs.forEach((e) => e?.dispose()); pm.dispose(); } };
}
