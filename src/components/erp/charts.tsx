import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { prefersReducedMotion } from "@/hooks/use-count-up";

export function BarsChart({ data, x, y, format, label, height = 240, signed = false }: { data: Record<string, unknown>[]; x: string; y: string; format: (n: number) => string; label: string; height?: number; signed?: boolean }) {
  return (
    <figure aria-label={label}>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey={x} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={0} />
            <YAxis tickFormatter={(v: number) => format(v)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={70} />
            <Tooltip formatter={(v: number) => format(v)} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", color: "var(--card-foreground)" }} cursor={{ fill: "var(--muted)" }} />
            <Bar dataKey={y} radius={[8, 8, 0, 0]} isAnimationActive={!prefersReducedMotion()}>
              {data.map((d, i) => <Cell key={i} fill={signed && Number(d[y]) < 0 ? "var(--destructive)" : i % 2 ? "var(--primary)" : "var(--oak)"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{label}: {data.map((d) => `${String(d[x])} ${format(Number(d[y]))}`).join(", ")}</figcaption>
    </figure>
  );
}
