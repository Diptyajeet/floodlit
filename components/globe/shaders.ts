/** The Earth. Day and night pictures are blended by the height of the sun at each pixel. */
export const earthVertex = (prelude: string, define: string) => `#version 300 es
${prelude}
${define}
in vec3 a_pos; // mercator x, mercator y, latitude in degrees
out vec2 v_ll;
void main() {
  vec2 raw = vec2(a_pos.x, a_pos.z > 89.0 ? -32768.0 : a_pos.z < -89.0 ? 32767.0 : 0.0);
  #ifdef GLOBE
  gl_Position = projectTile(a_pos.xy, raw);
  #else
  gl_Position = projectTile(a_pos.xy);
  #endif
  v_ll = vec2(a_pos.x * 360.0 - 180.0, a_pos.z);
}`;

export const earthFragment = `#version 300 es
precision highp float;
in vec2 v_ll;
out vec4 o;
uniform sampler2D u_day, u_night, u_relief, u_clouds;
uniform vec3 u_sun, u_cam;
uniform float u_alpha, u_even, u_detail, u_cloud, u_drift;
vec3 film(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 r = radians(v_ll);
  float cl = cos(r.y), sl = sin(r.y), cg = cos(r.x), sg = sin(r.x);
  vec3 n = vec3(cl * cg, cl * sg, sl), east = vec3(-sg, cg, 0.0), north = vec3(-sl * cg, -sl * sg, cl);
  vec3 view = normalize(u_cam - n);
  float s = dot(n, u_sun); // sine of the sun's height
  vec2 uv = vec2((v_ll.x + 180.0) / 360.0, (90.0 - v_ll.y) / 180.0), e = vec2(1.0 / 2900.0, 1.0 / 1450.0);
  vec3 day = texture(u_day, uv).rgb;
  float lum = dot(day, vec3(0.299, 0.587, 0.114));
  // Terrain: the slope of the height picture tilts the ground, so mountains catch the light and throw shade.
  float h = texture(u_relief, uv).r;
  float wet = (1.0 - smoothstep(0.03, 0.13, h)) * u_detail;
  vec2 slope = vec2(texture(u_relief, uv + vec2(e.x, 0.0)).r - texture(u_relief, uv - vec2(e.x, 0.0)).r, texture(u_relief, uv - vec2(0.0, e.y)).r - texture(u_relief, uv + vec2(0.0, e.y)).r);
  slope *= u_detail * smoothstep(0.1, 0.2, h) * 2.3;
  vec3 bump = normalize(n - east * slope.x - north * slope.y);
  // Clouds of one real day, drifting slowly, with a shadow on the side away from the sun.
  vec2 cuv = uv + vec2(u_drift, 0.0), away = vec2(dot(u_sun, east), -dot(u_sun, north)) * vec2(0.0016, 0.0032);
  float cloud = texture(u_clouds, cuv).r * u_cloud, under = texture(u_clouds, cuv + away).r * u_cloud;
  float sunUp = smoothstep(-0.06, 0.30, s), rough = clamp(dot(bump, u_sun), 0.0, 1.0);
  // The photograph is display colour: work in light, then bring it back.
  vec3 base = pow(mix(vec3(lum), day, 1.0), vec3(2.0));
  base = mix(base, vec3(lum * lum) * vec3(0.30, 0.55, 0.75) + base * vec3(0.20, 0.34, 0.36) + vec3(0.001, 0.005, 0.012), wet);
  vec3 warm = mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.975, 0.93), smoothstep(0.0, 0.35, s));
  vec3 lit = base * (vec3(0.10, 0.13, 0.17) * sunUp + warm * (0.12 * sunUp + 1.55 * rough * sunUp)) * (1.0 - 0.55 * under);
  vec3 mid = normalize(view + u_sun); float shine = max(dot(n, mid), 0.0);
  lit += warm * wet * sunUp * (pow(shine, 180.0) * 0.42 + pow(shine, 22.0) * 0.085) * (1.0 - under);
  lit = mix(lit, warm * (0.10 + 0.80 * clamp(s * 1.25, 0.0, 1.0)) * sunUp + vec3(0.02, 0.026, 0.035) * sunUp, cloud * 0.90);
  vec3 col = pow(film(lit * 1.02), vec3(0.476));
  // Night: the same land in deep shadow, so countries can still be found, with real city lights on top.
  vec3 city = texture(u_night, uv).rgb; float c = max(city.r, max(city.g, city.b));
  vec3 dark = mix(vec3(lum) * vec3(0.15, 0.18, 0.21) + vec3(0.012, 0.016, 0.02), vec3(lum) * vec3(0.03, 0.05, 0.08), wet) * (1.0 + 1.6 * (dot(bump, normalize(n + east * 0.5 + north * 0.5)) - dot(n, normalize(n + east * 0.5 + north * 0.5)))) + vec3(0.006, 0.010, 0.019);
  float town = smoothstep(0.14, 0.9, c); dark += (vec3(1.0, 0.72, 0.38) * town + vec3(0.35, 0.30, 0.24) * town * town) * 0.78 * (1.0 - 0.6 * cloud);
  dark = mix(dark, vec3(0.075, 0.09, 0.115), cloud * 0.5);
  float night = 1.0 - smoothstep(-0.2079, 0.02, s); // 1 when the sun is 12 degrees below the horizon
  col = mix(col, dark, night);
  // Air: thin in the middle, blue and thick towards the edge, orange where the sun is low.
  float edge = 1.0 - clamp(dot(n, view), 0.0, 1.0), air = pow(edge, 2.6), dusk = exp(-pow((s + 0.03) / 0.10, 2.0));
  vec3 sky = mix(vec3(0.34, 0.60, 0.95) * smoothstep(-0.18, 0.35, s), vec3(1.0, 0.50, 0.22), dusk * 0.55);
  col += sky * air * (0.52 * smoothstep(-0.3, 0.2, s) + 0.05) + vec3(0.16, 0.07, 0.02) * dusk * 0.45 * (0.35 + lum);
  float side = dot(bump, normalize(n * 0.9 - east * 0.55 + north * 0.65)) / dot(n, normalize(n * 0.9 - east * 0.55 + north * 0.65));
  vec3 even = (mix(vec3(lum), day, 0.9) * 0.86 + vec3(0.02, 0.03, 0.04)) * mix(1.0, side, 0.85) + vec3(0.10, 0.2, 0.34) * air;
  col = mix(col, even, u_even);
  o = vec4(col, 1.0) * u_alpha;
}`;

/** Space: everything around the Earth. Stars, and the glow of the air where a line of sight passes just above the ground. */
export const spaceVertex = `#version 300 es
layout(location=0) in vec2 a_pos;
out vec2 v_p;
void main() { v_p = a_pos; gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export const spaceFragment = `#version 300 es
precision highp float;
in vec2 v_p;
out vec4 o;
uniform mat4 u_back;
uniform vec3 u_cam, u_sun;
uniform float u_even, u_px;
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float stars(vec3 d, float cells, float rare) {
  vec3 q = d * cells, id = floor(q); float k = hash(id); if (k < rare) return 0.0;
  vec3 at = vec3(hash(id + 7.1), hash(id + 3.7), hash(id + 9.3)) * 0.6 + 0.2;
  float far = length(cross(at + id, d)), size = cells * u_px * (0.5 + 0.7 * hash(id + 1.3));
  return (1.0 - smoothstep(size * 0.4, size * 1.3, far)) * (0.25 + 0.75 * pow(hash(id + 5.5), 3.0));
}
void main() {
  vec4 f = u_back * vec4(v_p, 1.0, 1.0); vec3 d = normalize(f.xyz / f.w - u_cam);
  float t = -dot(u_cam, d); vec3 p = u_cam + t * d; float high = length(p) - 1.0;
  vec3 col = vec3(0.008, 0.013, 0.022) + vec3(0.92, 0.95, 1.0) * (stars(d, 90.0, 0.9) + stars(d, 46.0, 0.965)) * 0.8 * smoothstep(0.01, 0.12, high);
  if (t > 0.0) {
    float s = dot(normalize(p), u_sun), up = mix(smoothstep(-0.32, 0.30, s), 0.7, u_even), dusk = exp(-pow((s + 0.06) / 0.14, 2.0)) * (1.0 - u_even), a = max(high, 0.0);
    vec3 tint = mix(vec3(0.26, 0.55, 1.0), vec3(1.0, 0.50, 0.24), dusk * 0.5);
    col += tint * (exp(-a * 75.0) * 0.66 + exp(-a * 17.0) * 0.15) * (up * 0.95 + 0.05);
  }
  o = vec4(col, 1.0);
}`;

/** Every stadium. One square per ground, drawn from above: a pitch, its stand and four floodlight towers. */
export const lightVertex = (prelude: string, define: string) => `#version 300 es
${prelude}
${define}
in vec2 a_corner;
in vec2 a_at;
in vec4 a_look;  // radius in px, state, light 0..1, random phase
in vec4 a_more;  // day 0..1, age of a goal in seconds or -1, chosen 0/1, lowest zoom
uniform vec2 u_view;
uniform float u_zoom;
out vec2 v_p;
flat out vec4 v_look;
flat out vec4 v_more;
void main() {
  float shown = smoothstep(a_more.w - 0.35, a_more.w + 0.05, u_zoom);
  shown *= 1.0 - smoothstep(13.9, 14.9, u_zoom); // in the streets the real building takes over
  vec4 c = projectTile(a_at);
  float grow = 1.0 + 0.16 * max(0.0, u_zoom - 2.0);
  // A match in play is a small spark from any distance. Its full drawing comes at its own zoom level.
  bool playing = a_look.y > 1.5 && a_look.y < 5.5;
  float px = a_look.x * min(grow, 2.6) * (playing ? 0.42 + 0.58 * shown : 0.5 + 0.5 * shown);
  if (playing) shown = max(shown, 0.9 * (1.0 - smoothstep(13.9, 14.9, u_zoom)));
  float reach = a_look.y < 0.5 ? 1.6 : 4.2;
  v_p = a_corner * reach;
  v_look = a_look; v_look.x = px;
  v_more = a_more; v_more.w = shown;
  gl_Position = c + vec4(a_corner * reach * px * 2.0 / u_view * c.w, 0.0, 0.0);
  if (shown < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const lightFragment = `#version 300 es
precision highp float;
in vec2 v_p;
flat in vec4 v_look;
flat in vec4 v_more;
out vec4 o;
uniform float u_time, u_motion;
const vec3 LAMP = vec3(1.0, 0.965, 0.86);
const vec3 CHALK = vec3(0.90, 0.93, 0.90);
const vec3 TURF = vec3(0.20, 0.42, 0.26);
const vec3 GOAL = vec3(1.0, 0.36, 0.20);
float oval(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
void main() {
  vec2 p = v_p;
  float px = 1.0 / v_look.x, state = floor(v_look.y + 0.5), on = v_look.z, day = v_more.x;
  float d = length(p), rim = oval(p, vec2(1.0, 0.78));
  float line = 1.0 - smoothstep(px * 0.7, px * 1.9, abs(rim));
  vec3 rgb = vec3(0.0); float a = 0.0;            // rgb is premultiplied; light added without a is additive
  if (state < 0.5) {                               // dark: a small, dim outline
    float v = line * mix(0.34, 0.58, day) + (1.0 - smoothstep(0.0, px * 1.5, rim)) * 0.06;
    rgb = mix(CHALK, vec3(0.97), day) * v; a = v;
  } else if (state > 7.5 && state < 8.5) {         // postponed: outline with a bar across it
    float bar = (1.0 - smoothstep(px, px * 2.2, abs(p.x * 0.707 + p.y * 0.707))) * step(rim, 0.0);
    float bed = 1.0 - smoothstep(0.0, px * 2.0, rim - 0.12); a = bed * 0.55; rgb = vec3(0.02, 0.04, 0.035) * a;
    float v = max(line, bar) * 0.9; rgb = mix(rgb, CHALK, v); a = max(a, v);
  } else if (state > 8.5) {                        // time not confirmed: thin broken ring
    float dash = smoothstep(-0.1, 0.1, sin(atan(p.y, p.x) * 8.0));
    float bed = 1.0 - smoothstep(0.0, px * 2.0, rim - 0.12); a = bed * mix(0.30, 0.55, day); rgb = vec3(0.02, 0.04, 0.035) * a;
    float v = (1.0 - smoothstep(px * 0.9, px * 2.3, abs(rim))) * dash; rgb = mix(rgb, LAMP, v * 0.95); a = max(a, v * 0.95);
    rgb += LAMP * exp(-d * d * 1.8) * 0.16 * (1.0 - day);
  } else if (v_look.x < 5.5 && state > 1.5 && state < 5.5) { // in play, far away: one round lamp
    float bed = 1.0 - smoothstep(0.9, 1.5, d); a = bed * mix(0.3, 0.8, day); rgb = vec3(0.012, 0.035, 0.028) * a;
    float core = 1.0 - smoothstep(0.72, 0.72 + px * 1.4, d); float str = state > 1.5 && state < 2.5 || state > 4.5 ? 0.62 : 1.0;
    rgb = mix(rgb, vec3(1.0, 0.975, 0.89) * str, core); a = max(a, core);
    rgb += LAMP * exp(-d * d * 0.55) * 0.5 * str * mix(1.0, 0.25, day) * smoothstep(4.1, 2.4, d);
  } else {
    float live = state > 2.5 && state < 3.5 ? 1.0 : 0.0;
    float pulse = 1.0 + live * u_motion * 0.16 * sin(u_time * 1.5 + v_look.w * 6.283);
    // In daylight a glow disappears, so the ground gets a dark bed and a hard bright core instead.
    float bed = 1.0 - smoothstep(-px, px * 2.0, rim - mix(0.14, 0.42, day)); a = bed * mix(0.5, 0.55 + 0.37 * on, day); rgb = vec3(0.012, 0.035, 0.028) * a;
    float inside = 1.0 - smoothstep(-px, px, rim + 0.10);
    vec3 pitch = mix(TURF * (0.35 + 0.55 * on), LAMP, on * 0.80 * exp(-d * d * 0.9));
    rgb = mix(rgb, pitch, inside * (0.35 + 0.65 * on)); a = max(a, inside * (0.35 + 0.65 * on));
    rgb = mix(rgb, CHALK, line * (0.45 + 0.5 * on)); a = max(a, line * (0.45 + 0.5 * on));
    float halfway = (1.0 - smoothstep(px * 0.3, px * 1.3, abs(p.x))) * inside; rgb = mix(rgb, CHALK, halfway * 0.35 * on);
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 at = vec2(i == 0 || i == 3 ? -0.92 : 0.92, i < 2 ? 0.74 : -0.74);
      float fi = float(i), lamp = 1.0;
      if (state > 1.5 && state < 2.5) lamp = clamp(on * 4.6 - fi, 0.0, 1.0); // warming: one tower after another
      else if (state > 4.5 && state < 5.5) lamp = i == 0 || i == 2 ? 1.0 : 0.12;  // half-time: two towers
      else lamp = on;
      float q = length(p - at);
      float core = 1.0 - smoothstep(0.13, 0.13 + px * 1.6, q);
      rgb = mix(rgb, mix(CHALK * 0.35, vec3(1.0, 0.99, 0.95), lamp), core); a = max(a, core);
      vec2 f = p - at; float star = exp(-abs(f.x) * 9.0) * exp(-abs(f.y) * 2.6) + exp(-abs(f.y) * 9.0) * exp(-abs(f.x) * 2.6);
      glow += LAMP * lamp * (exp(-q * q * 7.0) * 0.75 + star * 0.28);
    }
    float halo = exp(-d * 1.55) * on * 1.05 + exp(-d * d * 0.75) * on * 0.42;
    glow += LAMP * halo * pulse;
    rgb += glow * (1.0 - 0.72 * (1.0 - smoothstep(-0.1, 0.25, rim))) * mix(0.9, 0.16, day) * smoothstep(4.1, 2.6, d);
  }
  if (v_more.y >= 0.0) {                           // a goal: two rings in the one accent colour
    float w = u_motion > 0.5 ? fract(u_time * 0.55) : 0.45;
    float ring = (1.0 - smoothstep(0.05, 0.16, abs(d - 1.3 - w * 2.0))) * (1.0 - w * 0.8) + (1.0 - smoothstep(0.04, 0.12, abs(d - 1.35)));
    rgb = mix(rgb, GOAL, clamp(ring, 0.0, 1.0)); a = max(a, clamp(ring, 0.0, 1.0));
  }
  if (v_more.z > 0.5) { float ring = 1.0 - smoothstep(px, px * 2.4, abs(d - 1.55)); rgb = mix(rgb, vec3(1.0), ring); a = max(a, ring); }
  o = vec4(rgb, a) * v_more.w;
}`;
