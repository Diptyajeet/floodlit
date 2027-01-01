import { Map as GlMap, setWorkerUrl, type CustomLayerInterface, type CustomRenderMethodInput, type StyleSpecification } from 'maplibre-gl';
import { subsolarPoint, sunAltitude } from '@/lib/astro/sun';
import type { LightState } from '@/lib/football/stadiumState';
import { earthFragment, earthVertex, lightFragment, lightVertex } from './shaders';

export interface Light { id: string; lat: number; lng: number; state: LightState; intensity: number; size: number; minZoom: number; goal: boolean; chosen?: boolean }
export interface ScreenPoint { x: number; y: number; visible: boolean }
export interface GlobeOptions {
  container: HTMLElement; center: [number, number]; zoom: number; reducedMotion: boolean;
  /** A small globe inside a page: no space kept free for panels, and the wheel scrolls the page. */
  plain?: boolean;
  /** Leave out the names of towns. */
  nameless?: boolean;
  onPick(id: string | null): void; onHover(id: string | null): void; onMove(zoom: number, center: { lat: number; lng: number }): void; onReady(): void; onStill(): void; onLost(): void;
}

setWorkerUrl('/vendor/maplibre-worker.mjs');
const RAD = Math.PI / 180;
const STATE: Record<LightState, number> = { dark: 0, today: 1, warming: 2, live: 3, 'in-progress': 4, 'half-time': 5, finished: 6, 'no-result': 7, postponed: 8, 'time-tbc': 9 };
const mercX = (lng: number) => (lng + 180) / 360;
const mercY = (lat: number) => (1 - Math.log(Math.tan(Math.PI / 4 + (Math.max(-85.05, Math.min(85.05, lat)) * RAD) / 2)) / Math.PI) / 2;

const style: StyleSpecification = {
  version: 8, projection: { type: 'globe' }, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { map: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  // No border layers and no country names: see D6 of the brief.
  layers: [
    { id: 'ground', type: 'background', minzoom: 3, paint: { 'background-color': '#14211d' } },
    { id: 'wood', type: 'fill', source: 'map', 'source-layer': 'landcover', minzoom: 3, filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass']]], paint: { 'fill-color': '#1a2c24', 'fill-opacity': 0.7 } },
    { id: 'park', type: 'fill', source: 'map', 'source-layer': 'park', minzoom: 8, paint: { 'fill-color': '#1d3328', 'fill-opacity': 0.6 } },
    { id: 'pitch', type: 'fill', source: 'map', 'source-layer': 'landuse', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['stadium', 'pitch']]], paint: { 'fill-color': '#2c5a3d' } },
    { id: 'water', type: 'fill', source: 'map', 'source-layer': 'water', minzoom: 3, paint: { 'fill-color': '#0b1517' } },
    { id: 'river', type: 'line', source: 'map', 'source-layer': 'waterway', minzoom: 8, paint: { 'line-color': '#0b1517', 'line-width': 1.2 } },
    { id: 'road', type: 'line', source: 'map', 'source-layer': 'transportation', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary', 'minor']]], paint: { 'line-color': '#2b3b36', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.4, 16, 5] } },
    { id: 'road-main', type: 'line', source: 'map', 'source-layer': 'transportation', minzoom: 6, filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]], paint: { 'line-color': '#3d4f48', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 16, 8] } },
    { id: 'building', type: 'fill', source: 'map', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': '#22322d' } },
    { id: 'towns', type: 'symbol', source: 'map', 'source-layer': 'place', minzoom: 5, filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'suburb']]], layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 10, 12, 14], 'symbol-sort-key': ['get', 'rank'] }, paint: { 'text-color': '#a5b3ac', 'text-halo-color': '#0b1513', 'text-halo-width': 1.4 } },
  ],
};

function program(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'Shader failed');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); return p;
}
function projection(gl: WebGL2RenderingContext, p: WebGLProgram, d: CustomRenderMethodInput['defaultProjectionData']) {
  const u = (n: string) => gl.getUniformLocation(p, n);
  gl.uniformMatrix4fv(u('u_projection_matrix'), false, d.mainMatrix as Float32List);
  gl.uniformMatrix4fv(u('u_projection_fallback_matrix'), false, d.fallbackMatrix as Float32List);
  gl.uniform4fv(u('u_projection_tile_mercator_coords'), d.tileMercatorCoords);
  gl.uniform4fv(u('u_projection_clipping_plane'), d.clippingPlane);
  gl.uniform4fv(u('u_projection_tile_origin'), d.tileOrigin);
  gl.uniform2fv(u('u_projection_tile_origin_position'), d.tileOriginPosition);
  gl.uniform1f(u('u_projection_transition'), d.projectionTransition);
}

export class Globe {
  readonly map: GlMap;
  private sun: [number, number, number] = [1, 0, 0]; private when = new Date();
  private even = false; private evenNow = 0; private motion: boolean; private spin = false; private tilesSeen = false;
  private lit: Light[] = []; private dark: Light[] = []; private dirty = true; private last = 0; private slow = 0; private ready = false; private gone = false;
  private start = performance.now(); private card = false; private follow: number | null = null;

  constructor(private readonly o: GlobeOptions) {
    this.motion = !o.reducedMotion;
    this.map = new GlMap({ container: o.container, style, center: o.center, zoom: o.zoom, minZoom: 0.6, maxZoom: 16, maxPitch: 0, dragRotate: false, pitchWithRotate: false, attributionControl: false, fadeDuration: 0, pixelRatio: Math.min(window.devicePixelRatio || 1, 2), canvasContextAttributes: { antialias: true, powerPreference: 'high-performance' } });
    if (o.plain) this.map.scrollZoom.disable();
    this.map.touchZoomRotate.disableRotation(); this.map.keyboard.disableRotation();
    this.pad();
    this.map.on('error', () => { /* A missing tile is not fatal: the Earth picture stays in place. */ });
    this.map.on('sourcedata', (e) => { if (e.sourceId === 'map' && e.tile) this.tilesSeen = true; });
    this.map.on('load', () => { this.map.addLayer(this.earthLayer(), 'towns'); this.map.addLayer(this.lightLayer()); if (o.nameless) this.map.removeLayer('towns'); });
    this.map.on('move', () => this.o.onMove(this.map.getZoom(), this.map.getCenter()));
    this.map.on('click', (e) => this.o.onPick(this.at(e.point.x, e.point.y)));
    this.map.on('mousemove', (e) => { const id = this.at(e.point.x, e.point.y); this.map.getCanvas().style.cursor = id ? 'pointer' : ''; this.o.onHover(id); });
    const stop = () => { if (this.spin) { this.spin = false; this.o.onStill(); } };
    for (const ev of ['mousedown', 'touchstart', 'wheel'] as const) this.map.on(ev, stop);
    o.container.addEventListener('keydown', stop);
    this.map.on('resize', () => this.pad());
    this.map.on('webglcontextlost', () => this.o.onLost());
    this.map.on('render', () => this.tick());
  }

  setLights(l: Light[]) { this.lit = [...l].sort((a, b) => a.size - b.size); this.dirty = true; this.map.triggerRepaint(); }
  setDark(l: Light[]) { this.dark = l; this.dirty = true; this.map.triggerRepaint(); }
  setTime(d: Date) { this.when = d; const s = subsolarPoint(d); this.sun = [Math.cos(s.lat * RAD) * Math.cos(s.lng * RAD), Math.cos(s.lat * RAD) * Math.sin(s.lng * RAD), Math.sin(s.lat * RAD)]; this.dirty = true; this.map.triggerRepaint(); }
  setEven(v: boolean) { this.even = v; this.dirty = true; this.map.triggerRepaint(); }
  /** While a day is played, turn gently towards the longitude where the football is. */
  setFollow(lng: number | null) { this.follow = this.motion ? lng : null; this.map.triggerRepaint(); }
  setSpin(v: boolean) { this.spin = v && this.motion; this.last = 0; this.map.triggerRepaint(); }
  /** Keep the middle of the globe clear of the day bar. */
  pad(card = this.card) { this.card = card; if (this.o.plain) return; const w = this.o.container.clientWidth, h = this.o.container.clientHeight; this.map.setPadding(w > 800 ? { top: 0, bottom: h > 560 ? 120 : 70, left: 0, right: card ? 300 : 0 } : card ? { top: 110, bottom: h * 0.5, left: 0, right: 0 } : { top: 170, bottom: 110, left: 0, right: 0 }); }
  zoomBy(d: number) { if (this.spin) this.o.onStill(); this.spin = false; if (this.motion) this.map.easeTo({ zoom: this.map.getZoom() + d, duration: 260 }); else this.map.jumpTo({ zoom: this.map.getZoom() + d }); }
  get spinning() { return this.spin; }
  flyTo(lat: number, lng: number, zoom?: number, offset: [number, number] = [0, 0]) {
    if (this.spin) this.o.onStill(); this.spin = false; const z = zoom ?? this.map.getZoom();
    if (this.motion) this.map.flyTo({ center: [lng, lat], zoom: z, offset, speed: 1.1, curve: 1.3, maxDuration: 2600, essential: true }); else this.map.jumpTo({ center: [lng, lat], zoom: z });
  }
  setArcs(arcs: { points: { lat: number; lng: number }[]; strong: boolean }[]) {
    if (!this.ready) return;
    const data = { type: 'FeatureCollection' as const, features: arcs.map((a) => ({ type: 'Feature' as const, properties: { strong: a.strong }, geometry: { type: 'LineString' as const, coordinates: a.points.map((p) => [p.lng, p.lat]) } })) };
    const src = this.map.getSource('arcs') as { setData(d: unknown): void } | undefined;
    if (src) return src.setData(data);
    this.map.addSource('arcs', { type: 'geojson', data });
    this.map.addLayer({ id: 'arcs-bed', type: 'line', source: 'arcs', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#07110e', 'line-width': ['case', ['get', 'strong'], 5, 3], 'line-opacity': 0.55 } }, 'lights');
    this.map.addLayer({ id: 'arcs', type: 'line', source: 'arcs', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#fff4d6', 'line-width': ['case', ['get', 'strong'], 2.4, 1.2], 'line-opacity': ['case', ['get', 'strong'], 0.95, 0.6] } }, 'lights');
  }
  /** Where a place is on screen, and whether it faces the visitor. */
  project(lat: number, lng: number): ScreenPoint {
    const c = this.map.getCenter(), p = this.map.project([lng, lat]), z = this.map.getZoom();
    const cos = Math.sin(lat * RAD) * Math.sin(c.lat * RAD) + Math.cos(lat * RAD) * Math.cos(c.lat * RAD) * Math.cos((lng - c.lng) * RAD);
    const { clientWidth: w, clientHeight: h } = this.o.container;
    return { x: p.x, y: p.y, visible: cos > (z > 5 ? 0.2 : 0.32) && p.x > -20 && p.y > -20 && p.x < w + 20 && p.y < h + 20 };
  }
  destroy() { this.gone = true; this.map.remove(); }

  private shownRadius(l: Light) { return l.size * Math.min(1 + 0.16 * Math.max(0, this.map.getZoom() - 2), 2.6); }
  private at(x: number, y: number): string | null {
    const z = this.map.getZoom(); let best: string | null = null, score = Infinity;
    for (const [list, pad, bias] of [[this.lit, 12, 0], [this.dark, 9, 14]] as const) for (const l of list) {
      if (l.minZoom - 0.2 > z) continue; const p = this.project(l.lat, l.lng); if (!p.visible) continue;
      const d = Math.hypot(p.x - x, p.y - y); if (d < this.shownRadius(l) * 1.2 + pad && d + bias < score) { score = d + bias; best = l.id; }
    }
    return best;
  }
  private tick() {
    if (this.gone) return; const t = performance.now(), dt = this.last ? t - this.last : 16; this.last = t;
    if (this.spin && dt < 200) { const c = this.map.getCenter(); this.map.jumpTo({ center: [c.lng - dt * 0.0008, c.lat] }); }
    else if (this.follow !== null && dt < 200) { const c = this.map.getCenter(), gap = ((((this.follow - c.lng) % 360) + 540) % 360) - 180; if (Math.abs(gap) > 0.5) this.map.jumpTo({ center: [c.lng + gap * Math.min(1, dt * 0.0011), c.lat] }); }
    // Lower the resolution when frames keep dropping.
    if (this.ready && dt > 42 && dt < 400) this.slow++; else if (dt < 24) this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 90 && this.map.getPixelRatio() > 1) { this.map.setPixelRatio(1); this.slow = -400; }
    const moving = this.spin || this.follow !== null || (this.motion && this.lit.some((l) => l.state === 'live' || l.goal)) || Math.abs(this.evenNow - Number(this.even)) > 0.01;
    if (moving && !document.hidden) this.map.triggerRepaint();
  }

  private earthLayer(): CustomLayerInterface {
    let prog: WebGLProgram | null = null, variant = '', vao: WebGLVertexArrayObject, count = 0; const tex: WebGLTexture[] = []; let loaded = 0;
    return {
      id: 'earth', type: 'custom',
      onAdd: (map, g) => {
        const gl = g as WebGL2RenderingContext, v: number[] = [], ix: number[] = [], cols = 120, lats = [90, 85.05, ...Array.from({ length: 85 }, (_, i) => 84 - i * 2), -85.05, -90];
        for (const la of lats) for (let i = 0; i <= cols; i++) v.push(i / cols, mercY(la), la);
        for (let r = 0; r < lats.length - 1; r++) for (let i = 0; i < cols; i++) { const a = r * (cols + 1) + i, b = a + cols + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
        count = ix.length; vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
        const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
        ['day', 'night'].forEach((name, i) => {
          tex[i] = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex[i]!); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 18, 17, 255]));
          const put = (w: number, then?: () => void) => { const im = new Image(); im.decoding = 'async'; im.src = `/earth/${name}-${w}.webp`; im.decode().then(() => {
            if (this.gone) return; gl.bindTexture(gl.TEXTURE_2D, tex[i]!); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
            map.triggerRepaint(); then?.();
          }).catch(() => then?.()); };
          if (this.o.plain && name === 'night') { loaded++; return; } // small globes are always in even light
          put(2048, () => { if (++loaded === 2) { this.ready = true; this.o.onReady(); } if (!this.o.plain && Math.min(window.innerWidth, window.innerHeight) * (window.devicePixelRatio || 1) > 800) put(4096); });
        });
      },
      render: (g, a) => {
        const gl = g as WebGL2RenderingContext, z = this.map.getZoom(); const alpha = this.tilesSeen ? 1 - Math.max(0, Math.min(1, (z - 4.1) / 1.5)) : 1; if (alpha <= 0) return;
        if (!prog || variant !== a.shaderData.variantName) { prog = program(gl, earthVertex(a.shaderData.vertexShaderPrelude, a.shaderData.define).replace('in vec3 a_pos;', 'layout(location=0) in vec3 a_pos;'), earthFragment); variant = a.shaderData.variantName; }
        this.evenNow += (Number(this.even) - this.evenNow) * (this.motion ? 0.15 : 1);
        gl.useProgram(prog); projection(gl, prog, a.defaultProjectionData); const u = (n: string) => gl.getUniformLocation(prog!, n);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[0]!); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[1]!);
        gl.uniform1i(u('u_day'), 0); gl.uniform1i(u('u_night'), 1); gl.uniform3fv(u('u_sun'), this.sun); gl.uniform1f(u('u_alpha'), alpha); gl.uniform1f(u('u_even'), this.evenNow);
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
      },
    };
  }

  private lightLayer(): CustomLayerInterface {
    let prog: WebGLProgram | null = null, variant = '', vao: WebGLVertexArrayObject, buf: WebGLBuffer, n = 0;
    return {
      id: 'lights', type: 'custom',
      onAdd: (_m, g) => {
        const gl = g as WebGL2RenderingContext; vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        buf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        for (const [loc, size, off] of [[1, 2, 0], [2, 4, 8], [3, 4, 24]] as const) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 40, off); gl.vertexAttribDivisor(loc, 1); }
        gl.bindVertexArray(null);
      },
      render: (g, a) => {
        const gl = g as WebGL2RenderingContext;
        if (this.dirty) {
          const all = [...this.dark, ...this.lit], d = new Float32Array(all.length * 10);
          all.forEach((l, i) => { const day = this.even ? 1 : Math.max(0, Math.min(1, (sunAltitude(this.when, l.lat, l.lng) + 8) / 10)); d.set([mercX(l.lng), mercY(l.lat), l.size, STATE[l.state], l.intensity, (Math.abs(l.lng * 7.13 + l.lat * 3.7) % 1), day, l.goal ? 1 : -1, l.chosen ? 1 : 0, l.minZoom], i * 10); });
          gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); n = all.length; this.dirty = false;
        }
        if (!n) return;
        if (!prog || variant !== a.shaderData.variantName) {
          const vs = lightVertex(a.shaderData.vertexShaderPrelude, a.shaderData.define).replace('in vec2 a_corner;', 'layout(location=0) in vec2 a_corner;').replace('in vec2 a_at;', 'layout(location=1) in vec2 a_at;').replace('in vec4 a_look;', 'layout(location=2) in vec4 a_look;').replace('in vec4 a_more;', 'layout(location=3) in vec4 a_more;');
          prog = program(gl, vs, lightFragment); variant = a.shaderData.variantName;
        }
        gl.useProgram(prog); projection(gl, prog, a.defaultProjectionData); const u = (k: string) => gl.getUniformLocation(prog!, k);
        gl.uniform2f(u('u_view'), this.o.container.clientWidth, this.o.container.clientHeight); gl.uniform1f(u('u_zoom'), this.map.getZoom());
        gl.uniform1f(u('u_time'), (performance.now() - this.start) / 1000); gl.uniform1f(u('u_motion'), this.motion ? 1 : 0);
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null);
      },
    };
  }
}
export const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
