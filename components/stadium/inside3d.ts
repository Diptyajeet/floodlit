// Shows the stadium model from the air or from a seat. It draws only when something moves.
import * as T from 'three';
import { buildStadium, type StadiumOptions } from './build3d';
export type Seat = 'air' | 'main' | 'goal' | 'top' | 'side' | 'centre';
export interface Inside { view(s: Seat): void; night(v: boolean): void; look(dx: number, dy: number): void; zoom(k: number): void; destroy(): void }
export interface ViewOptions extends StadiumOptions { night: boolean; reduced: boolean; start?: Seat; /** Turn a little when the picture first appears. */ sweep?: boolean; /** The browser took the graphics card away. */ onLost?(): void }
const RAD = Math.PI / 180, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
export async function buildInside(box: HTMLElement, o: ViewOptions): Promise<Inside> {
  // Browsers may take the graphics card away at any moment. Ours listens first, so that the page can go back to the drawing.
  const canvas = document.createElement('canvas'); let lost = false, gone = () => { lost = true; }; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); e.stopImmediatePropagation(); gone(); });
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }), release = () => gl?.getExtension('WEBGL_lose_context')?.loseContext(); if (!gl || gl.isContextLost() || !gl.getShaderPrecisionFormat(gl.VERTEX_SHADER, gl.HIGH_FLOAT)) throw new Error('No WebGL');
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.light ? 1.5 : 2)); renderer.domElement.setAttribute('aria-hidden', 'true');
  let m; try { m = await buildStadium(renderer, o); m.night(o.night); if (!lost) await renderer.compileAsync(m.scene, new T.PerspectiveCamera()); if (lost) throw new Error('WebGL was lost'); } catch (e) { renderer.dispose(); release(); throw e; } box.appendChild(renderer.domElement);
  const cam = new T.PerspectiveCamera(50, 1, 0.3, 5000), { seats } = m;
  const far = (m.radius * 2.95), orbit = { a: -56 * RAD, e: 27 * RAD, r: far }, goal = { ...orbit }, aim = { yaw: 0, tilt: 0 }, want = { yaw: 0, tilt: 0 }; let mode: Seat = o.start ?? 'main', move: { p: T.Vector3; q: T.Quaternion; fov: number; t: number; ms: number } | null = null, sweep = 0, raf = 0, dead = false, last = 0, narrow = false;
  const pos = new T.Vector3(), rot = new T.Quaternion(), turn = new T.Euler(0, 0, 0, 'YXZ'), probe = new T.PerspectiveCamera();
  const fov = () => (mode === 'air' ? (narrow ? 50 : 36) : narrow ? 78 : 62);
  const stand = () => { if (mode === 'air') { pos.set(Math.sin(orbit.a) * Math.cos(orbit.e), Math.sin(orbit.e), Math.cos(orbit.a) * Math.cos(orbit.e)).multiplyScalar(orbit.r); pos.y += 4; probe.position.copy(pos); probe.lookAt(0, m.top[1] * 0.22, 0); rot.copy(probe.quaternion); } else { pos.set(...seats[mode][0]); rot.setFromEuler(turn.set(aim.tilt, aim.yaw, 0)); } };
  const face = (s: Seat) => { mode = s; if (s === 'air') return; const [p, q] = seats[s], v = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); aim.yaw = want.yaw = Math.atan2(-v.x, -v.z); aim.tilt = want.tilt = Math.asin(v.y); };
  const draw = (t: number) => {
    raf = 0; if (dead) return; const dt = last ? Math.min(60, t - last) : 16; last = t; const k = o.reduced ? 1 : 1 - Math.exp(-dt * 0.011); let busy = false;
    const near = <K extends string>(x: Record<K, number>, y: Record<K, number>, key: K) => { const d = y[key] - x[key]; if (Math.abs(d) < 1e-4) x[key] = y[key]; else { x[key] += d * k; busy = true; } };
    if (sweep) { const q = Math.min(1, (t - sweep) / 3800); goal.a = orbit.a = (-56 - 70 * (1 - (1 - (1 - q) ** 3))) * RAD; if (q >= 1) sweep = 0; busy = true; }
    near(orbit, goal, 'a'); near(orbit, goal, 'e'); near(orbit, goal, 'r'); near(aim, want, 'yaw'); near(aim, want, 'tilt'); stand();
    if (move) { const q = Math.min(1, (t - move.t) / move.ms), e = ease(q); cam.position.lerpVectors(move.p, pos, e); cam.position.y += Math.sin(Math.PI * e) * (move.ms > 1200 ? m.roofTop * 0.9 : 7); cam.quaternion.slerpQuaternions(move.q, rot, e); cam.fov = move.fov + (fov() - move.fov) * e; if (q >= 1) move = null; busy = true; } else { cam.position.copy(pos); cam.quaternion.copy(rot); cam.fov = fov(); }
    cam.updateProjectionMatrix(); renderer.render(m.scene, cam); if (busy) ask(); else last = 0;
  };
  const ask = () => { if (!raf && !dead) raf = requestAnimationFrame(draw); };
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h); cam.aspect = w / h; narrow = w < h; ask(); }, ro = new ResizeObserver(size); ro.observe(box);
  face(mode); if (o.sweep && !o.reduced && mode === 'air') { sweep = performance.now(); orbit.a = goal.a = -126 * RAD; } size();
  gone = () => { lost = true; if (!dead) { dead = true; cancelAnimationFrame(raf); ro.disconnect(); o.onLost?.(); } };
  return {
    view: (s) => { const was = mode; if (s === was) return; const from = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, t: performance.now(), ms: was === 'air' || s === 'air' ? 1900 : 1100 }; sweep = 0; face(s); move = o.reduced ? null : from; ask(); },
    night: (v) => { m.night(v); ask(); },
    look: (dx, dy) => { if (move) return; sweep = 0; if (mode === 'air') { goal.a -= dx * 1.25; goal.e = clamp(goal.e + dy, 7 * RAD, 82 * RAD); } else { want.yaw += dx; want.tilt = clamp(want.tilt + dy, -1.2, 1.2); } ask(); },
    zoom: (k) => { if (mode !== 'air') return; sweep = 0; goal.r = clamp(goal.r * k, m.radius * 1.25, far * 1.35); ask(); },
    destroy: () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); m.destroy(); renderer.dispose(); release(); renderer.domElement.remove(); },
  };
}
