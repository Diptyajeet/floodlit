// Makes two grey pictures that give the Earth depth: terrain (0 is water, land starts higher) and the clouds of one real day.
// Needs in data/raw/nasa: day.jpg and elev.jpg (Blue Marble), and sky.jpg, the VIIRS true colour picture of 19 September 2026 from NASA GIBS.
import sharp from 'sharp';
const W = 4096, H = 2048, raw = (f) => sharp(`data/raw/nasa/${f}.jpg`, { limitInputPixels: false }).resize(W, H).removeAlpha().toColourspace('srgb').raw().toBuffer();
const [day, elev, sky] = await Promise.all(['day', 'elev', 'sky'].map(raw)), land = Buffer.alloc(W * H), cloud = Buffer.alloc(W * H);
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
for (let i = 0; i < W * H; i++) {
  const r = day[i * 3], g = day[i * 3 + 1], b = day[i * 3 + 2], e = elev[i * 3] / 255, lat = 90 - ((Math.floor(i / W) + 0.5) * 180) / H;
  const wet = (1 - step(0.008, 0.03, e)) * step(4, 22, b - Math.max(r, g * 0.9));
  land[i] = Math.round(255 * (1 - wet) * (0.16 + 0.84 * Math.sqrt(e)));
  // A cloud is bright and has no colour. Dim grey stripes are the sun on the sea. Near the poles ice looks the same, so the picture fades out there.
  const s = [sky[i * 3], sky[i * 3 + 1], sky[i * 3 + 2]], lo = Math.min(...s), hi = Math.max(...s);
  cloud[i] = Math.round(255 * step(0.36, 1.02, (lo - 1.15 * (hi - lo)) / 255) * step(-66, -56, lat) * (1 - step(64, 74, lat)));
}
const save = (buf, n, w, quality) => sharp(buf, { raw: { width: W, height: H, channels: 1 } }).resize(w, w / 2).webp({ quality }).toFile(`public/earth/${n}-${w}.webp`);
await Promise.all([save(land, 'relief', 2048, 82), save(land, 'relief', 4096, 80), save(cloud, 'clouds', 2048, 58)]);
