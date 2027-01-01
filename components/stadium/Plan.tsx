/** A plan of the ground drawn from its facts: more seats make a deeper bowl, each tier is a ring. An illustration, not a survey. */
export interface Shape { tiers: number; roof: 'full' | 'sides' | 'main' | 'none' | 'closing'; form: 'bowl' | 'box' | 'oval' | 'horseshoe'; track: boolean }
function ring(w: number, h: number, n: number) { const p: string[] = []; for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push(`${(Math.sign(c) * Math.abs(c) ** (2 / n) * w).toFixed(1)},${(Math.sign(s) * Math.abs(s) ** (2 / n) * h).toFixed(1)}`); } return `M${p.join('L')}Z`; }
export function Plan({ capacity, shape, label, quiet }: { capacity: number; shape: Shape; label?: string; quiet?: boolean }) {
  const n = { bowl: 3.2, box: 9, oval: 2.15, horseshoe: 2.4 }[shape.form], gap = shape.track ? 24 : 9, depth = 14 + Math.sqrt(capacity) * 0.215, t = shape.tiers;
  const at = (k: number) => [56 + gap + depth * k, 37 + gap * (shape.track ? 0.95 : 1) + depth * k * 0.94] as const, steps = Array.from({ length: t }, (_, i) => i);
  const [W, H] = at(1), open = shape.form === 'horseshoe';
  return (
    <svg className="plan" viewBox="-160 -128 320 256" role={quiet ? undefined : 'img'} aria-hidden={quiet || undefined} aria-label={label}>
      <g strokeWidth="1">
        <path d={ring(...at(1), n)} fill="#16281f" stroke="#a9b8af" />
        {steps.map((i) => <path key={i} d={ring(...at(1 - i / t), n)} fill={['#1b332a', '#20392f', '#264337', '#2c4c3f'][i]} stroke="#5d7468" />)}
        {steps.flatMap((i) => Array.from({ length: 3 }, (_, k) => <path key={`${i}-${k}`} d={ring(...at((i + (k + 1) / 4) / t), n)} stroke="#40584c" strokeWidth=".5" />))}
        {open ? <rect x={W - depth - gap - 6} y={-37} width={depth + gap + 12} height="74" fill="#0b1814" stroke="none" /> : null}
        {shape.roof === 'full' || shape.roof === 'closing' ? <path d={`${ring(...at(1.05), n)}${ring(...at(0.42), n)}`} fillRule="evenodd" fill="#eef1ea" fillOpacity=".13" stroke="#eef1ea" strokeOpacity=".7" /> : null}
        {shape.roof === 'closing' ? <path d={`M${-at(0.42)[0]} 0H${at(0.42)[0]}`} stroke="#eef1ea" strokeDasharray="4 4" strokeOpacity=".6" /> : null}
        {shape.roof === 'sides' || shape.roof === 'main' ? [-1, ...(shape.roof === 'sides' ? [1] : [])].map((s) => <rect key={s} x={-W * 0.72} y={s < 0 ? -H - 2 : H - depth * 0.55 + 2} width={W * 1.44} height={depth * 0.55} fill="#eef1ea" fillOpacity=".16" stroke="#eef1ea" strokeOpacity=".7" />) : null}
        <path d={ring(...at(0), shape.track ? 2.6 : n)} fill={shape.track ? '#4b3a31' : '#14261d'} stroke="#5d7468" />
      </g>
      <g stroke="#eef1ea" strokeWidth="1" strokeOpacity=".85"><rect x="-52.5" y="-34" width="105" height="68" fill="#24503a" /><path d="M0-34V34M-52.5-20H-36V20H-52.5M52.5-20H36V20H52.5M-52.5-9H-47V9H-52.5M52.5-9H47V9H52.5" /><circle r="9.15" /></g>
      <g fill="#fff0c9" stroke="none">{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => <circle key={`${x}${y}`} cx={x! * Math.min(150, W * 0.84 + 12)} cy={y! * Math.min(120, H * 0.84 + 11)} r="4.2" />)}</g>
    </svg>);
}
