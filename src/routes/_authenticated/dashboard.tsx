import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Ship, KanbanSquare, Warehouse, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCountUp } from "@/hooks/use-count-up";
import { useSession } from "@/hooks/use-session";
import { APP } from "@/config/app";

const dashboardQuery = queryOptions({
  queryKey: ["dashboard"],
  queryFn: async () => {
    const [deals, ships, lots, invoices] = await Promise.all([
      supabase.from("deals").select("value, stage"),
      supabase.from("shipments").select("id, reference, vessel, origin_port, destination_port, origin_lat, origin_lng, dest_lat, dest_lng, eta, status, progress, containers").order("eta"),
      supabase.from("inventory_lots").select("volume_m3, status"),
      supabase.from("invoices").select("amount, vat, status"),
    ]);
    return {
      deals: deals.data ?? [],
      ships: ships.data ?? [],
      lots: lots.data ?? [],
      invoices: invoices.data ?? [],
    };
  },
});

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: `Dashboard — ${APP.name}` },
      { name: "description", content: "Pipeline, shipments, stock and receivables at a glance." },
      { property: "og:title", content: `Dashboard — ${APP.name}` },
      { property: "og:description", content: "Pipeline, shipments, stock and receivables at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery),
  component: Dashboard,
  errorComponent: () => <p className="text-destructive">The dashboard didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

const gbp = (n: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);

function Kpi({ label, value, format, icon: Icon, note }: { label: string; value: number; format: (n: number) => string; icon: typeof Ship; note: string }) {
  const v = useCountUp(value);
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary"><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{format(v)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

// Northern Europe projection box
const proj = (lat: number, lng: number) => ({ x: ((lng + 10) / 40) * 400, y: ((65 - lat) / 18) * 240 });

function Dashboard() {
  const me = useSession();
  const { deals, ships, lots, invoices } = useSuspenseQuery(dashboardQuery).data;
  const open = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const pipeline = open.reduce((s, d) => s + Number(d.value), 0);
  const active = ships.filter((s) => s.status !== "delivered");
  const stock = lots.filter((l) => l.status !== "quarantine").reduce((s, l) => s + Number(l.volume_m3), 0);
  const outstanding = invoices.filter((i) => i.status === "sent" || i.status === "overdue").reduce((s, i) => s + Number(i.amount) + Number(i.vat), 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-oak-deep">Good day</p>
        <h1 className="mt-1 text-4xl font-semibold">{me?.name.split(" ")[0]}, here's the yard today.</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Open pipeline" value={pipeline} format={gbp} icon={KanbanSquare} note={`${open.length} open deals`} />
        <Kpi label="Shipments in motion" value={active.length} format={(n) => Math.round(n).toString()} icon={Ship} note={`${active.reduce((s, x) => s + x.containers, 0)} containers`} />
        <Kpi label="Yard stock" value={stock} format={(n) => `${n.toFixed(1)} m³`} icon={Warehouse} note={`${lots.length} lots on site`} />
        <Kpi label="Receivables" value={outstanding} format={gbp} icon={Receipt} note="Sent and overdue, inc. VAT" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <section className="overflow-hidden rounded-3xl bg-burgundy p-6 text-cream" aria-labelledby="routes-h">
          <h2 id="routes-h" className="text-2xl font-semibold">Live routes</h2>
          <p className="text-sm text-cream/70">North Sea and Baltic lanes, imports and exports.</p>
          <svg viewBox="0 0 400 240" className="mt-4 w-full" role="img" aria-label="Map of active shipment routes">
            <rect width="400" height="240" rx="16" fill="var(--burgundy-deep)" opacity="0.5" />
            {active.map((s) => {
              if (s.origin_lat == null || s.dest_lat == null || s.origin_lng == null || s.dest_lng == null) return null;
              const a = proj(Number(s.origin_lat), Number(s.origin_lng));
              const b = proj(Number(s.dest_lat), Number(s.dest_lng));
              const mx = (a.x + b.x) / 2;
              const my = Math.min(a.y, b.y) - 30;
              const t = s.progress / 100;
              const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x;
              const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
              return (
                <g key={s.id}>
                  <path d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`} fill="none" stroke="var(--oak)" strokeWidth="1.6" className="animate-route" />
                  <circle cx={a.x} cy={a.y} r="3" fill="var(--cream)" />
                  <circle cx={b.x} cy={b.y} r="3" fill="var(--cream)" />
                  <circle cx={px} cy={py} r="5" fill="var(--oak)" stroke="var(--cream)" strokeWidth="1.5" />
                  <text x={b.x + 6} y={b.y + 4} fontSize="9" fill="var(--cream)" opacity="0.8">{s.destination_port}</text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="rounded-3xl border bg-card p-6" aria-labelledby="voy-h">
          <h2 id="voy-h" className="text-2xl font-semibold">Voyages</h2>
          <ul className="mt-4 space-y-4">
            {active.map((s, i) => (
              <li key={s.id}>
                <div className="flex justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{s.vessel} · {s.origin_port} → {s.destination_port}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{s.progress}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={s.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.reference} progress`}>
                  <div className="animate-fill-bar h-full rounded-full bg-oak" style={{ width: `${s.progress}%`, animationDelay: `${i * 90}ms` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{s.reference} · ETA {s.eta ? new Date(s.eta).toLocaleDateString("en-GB") : "—"} · {s.status.replace("_", " ")}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
