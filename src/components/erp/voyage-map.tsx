import { useCountUp } from "@/hooks/use-count-up";

const proj = (lat: number, lng: number) => ({ x: 30 + ((lng + 80) / 100) * 300, y: 35 + ((60 - lat) / 105) * 165 });

/** One route with a ship marker that sails from the origin to its current position (progress 0–100). */
export function VoyageMap({ from, to, a, b, progress }: { from: string; to: string; a: { lat: number; lng: number } | null; b: { lat: number; lng: number } | null; progress: number }) {
  const t = useCountUp(progress, 2200) / 100;
  if (!a || !b) return <p className="text-sm text-muted-foreground">Port positions are not known for this route.</p>;
  const p = proj(a.lat, a.lng), q = proj(b.lat, b.lng);
  const mx = (p.x + q.x) / 2, my = Math.min(p.y, q.y) - 40;
  const pt = (u: number) => ({ x: (1 - u) ** 2 * p.x + 2 * (1 - u) * u * mx + u * u * q.x, y: (1 - u) ** 2 * p.y + 2 * (1 - u) * u * my + u * u * q.y });
  const s = pt(t), ahead = pt(Math.min(1, t + 0.02));
  const angle = (Math.atan2(ahead.y - s.y, ahead.x - s.x) * 180) / Math.PI;
  const d = `M${p.x} ${p.y} Q${mx} ${my} ${q.x} ${q.y}`;
  return (
    <svg viewBox="0 0 400 240" className="w-full" role="img" aria-label={`Route from ${from} to ${to}, ${Math.round(progress)}% of the voyage complete`}>
      <rect width="400" height="240" rx="16" fill="var(--burgundy-deep)" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={i * 50} y1="0" x2={i * 50} y2="240" stroke="var(--cream)" opacity="0.05" />)}
      <path d={d} fill="none" stroke="var(--cream)" strokeOpacity="0.25" strokeWidth="2" />
      <path d={d} fill="none" stroke="var(--oak)" strokeWidth="2.4" className="animate-route" />
      <circle cx={p.x} cy={p.y} r="4" fill="var(--cream)" /><text x={p.x + 7} y={p.y - 6} fontSize="10" fill="var(--cream)">{from}</text>
      <circle cx={q.x} cy={q.y} r="4" fill="var(--cream)" /><text x={q.x + 7} y={q.y + 14} fontSize="10" fill="var(--cream)">{to}</text>
      <g transform={`translate(${s.x} ${s.y}) rotate(${angle})`}>
        <path d="M-10 -1 L8 -1 L12 3 L-8 3 Z" fill="var(--oak)" stroke="var(--cream)" strokeWidth="1" />
        <rect x="-6" y="-6" width="4" height="5" fill="var(--cream)" /><rect x="-1" y="-6" width="4" height="5" fill="var(--cream)" opacity="0.8" />
      </g>
    </svg>
  );
}
