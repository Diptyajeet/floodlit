const RAD = Math.PI / 180;
type P = { lat: number; lng: number };
/** Great-circle distance in kilometres. */
export function distanceKm(a: P, b: P): number {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lng - a.lng) * RAD) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Points along the shortest path, with longitudes kept continuous across the date line. */
export function greatCircle(a: P, b: P, steps = 64): P[] {
  const v = (p: P) => [Math.cos(p.lat * RAD) * Math.cos(p.lng * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lng * RAD), Math.sin(p.lat * RAD)] as const;
  const A = v(a), B = v(b);
  const w = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
  if (w < 1e-6) return [a, b];
  const out: P[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps, p = Math.sin((1 - f) * w) / Math.sin(w), q = Math.sin(f * w) / Math.sin(w);
    const [x, y, z] = [0, 1, 2].map((k) => p * A[k]! + q * B[k]!) as [number, number, number];
    let lng = Math.atan2(y, x) / RAD;
    const prev = out.at(-1);
    if (prev) { while (lng - prev.lng > 180) lng -= 360; while (lng - prev.lng < -180) lng += 360; }
    out.push({ lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lng });
  }
  return out;
}
