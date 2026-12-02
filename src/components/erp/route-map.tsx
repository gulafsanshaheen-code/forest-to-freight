type Leg = {
  id: string; destination_port: string; progress: number;
  origin_lat: number | null; origin_lng: number | null; dest_lat: number | null; dest_lng: number | null;
};
const proj = (lat: number, lng: number) => ({ x: 30 + ((lng + 80) / 100) * 300, y: 35 + ((60 - lat) / 105) * 165 });

export function RouteMap({ legs, highlight }: { legs: Leg[]; highlight?: string | null }) {
  return (
    <svg viewBox="0 0 400 240" className="w-full" role="img" aria-label="Map of shipment routes">
      <rect width="400" height="240" rx="16" fill="var(--burgundy-deep)" opacity="0.5" />
      {legs.map((s) => {
        if (s.origin_lat == null || s.dest_lat == null || s.origin_lng == null || s.dest_lng == null) return null;
        const a = proj(Number(s.origin_lat), Number(s.origin_lng));
        const b = proj(Number(s.dest_lat), Number(s.dest_lng));
        const mx = (a.x + b.x) / 2;
        const my = Math.min(a.y, b.y) - 30;
        const t = s.progress / 100;
        const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x;
        const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
        const dim = highlight && highlight !== s.id;
        return (
          <g key={s.id} opacity={dim ? 0.3 : 1} style={{ transition: "opacity .3s" }}>
            <path d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`} fill="none" stroke="var(--oak)" strokeWidth={highlight === s.id ? 2.6 : 1.6} className="animate-route" />
            <circle cx={a.x} cy={a.y} r="3" fill="var(--cream)" />
            <circle cx={b.x} cy={b.y} r="3" fill="var(--cream)" />
            <circle cx={px} cy={py} r="5" fill="var(--oak)" stroke="var(--cream)" strokeWidth="1.5" style={{ transition: "cx .8s, cy .8s" }} />
            <text x={b.x + 6} y={b.y + 4} fontSize="9" fill="var(--cream)" opacity="0.8">{s.destination_port}</text>
          </g>
        );
      })}
    </svg>
  );
}
