import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable, Kpi, Panel } from "@/components/erp/kit";
import { BarsChart } from "@/components/erp/charts";
import { profitQuery } from "@/lib/profit";
import { money } from "@/lib/calc";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/m/profit")({
  head: () => pageHead("Container controlling", "Revenue minus purchase cost minus landed cost."),
  loader: ({ context }) => context.queryClient.ensureQueryData(profitQuery),
  component: ProfitPage,
  errorComponent: () => <p className="text-destructive">Profit didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function ProfitPage() {
  const { data } = useSuspenseQuery(profitQuery);
  const rows = data.filter((r) => r.revenue || r.purchase || r.landed);
  const tot = rows.reduce((a, r) => ({ revenue: a.revenue + r.revenue, profit: a.profit + r.profit }), { revenue: 0, profit: 0 });
  return (
    <div className="space-y-6">
      <PageHeader icon={TrendingUp} title="Container controlling" subtitle="EUR controlling · USD purchase conversion shown per container." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Revenue" value={tot.revenue} format={(n) => money(n)} />
        <Kpi label="Profit" value={tot.profit} format={(n) => money(n)} />
        <Kpi label="Average margin" value={tot.revenue ? (tot.profit / tot.revenue) * 100 : 0} format={(n) => `${n.toFixed(1)}%`} />
      </div>
      <Panel title="Margin % by shipment"><BarsChart data={rows.map((r) => ({ shipment: r.reference, pct: Math.round(r.pct * 10) / 10 }))} x="shipment" y="pct" format={(n) => `${n}%`} label="Margin by shipment" signed /></Panel>
      <DataTable filename="profit-per-shipment" rows={rows} cols={[
        { key: "reference", label: "Shipment", render: (r) => <Link to="/m/shipments/$id" params={{ id: r.id }} className="font-mono underline">{r.reference}</Link> },
        { key: "revenue", label: "Revenue", csv: (r) => r.revenue.toFixed(2), render: (r) => <>{money(r.revenue)}{r.estimated ? <span className="ml-1 text-xs text-muted-foreground" title="No estimated unsold revenue included">est.</span> : null}</> },
        { key: "purchase", label: "Purchase cost", csv: (r) => r.purchase.toFixed(2), render: (r) => money(r.purchase) },
        { key: 'purchaseUsd', label: 'Purchase USD', render: r=>money(r.purchaseUsd,'USD',2) },
        { key: 'rate', label: 'USD → EUR', render:r=>r.rate.toFixed(4) },
        { key: "landed", label: "Landed cost", csv: (r) => r.landed.toFixed(2), render: (r) => money(r.landed) },
        { key: "profit", label: "Profit", csv: (r) => r.profit.toFixed(2), render: (r) => <strong className={r.profit < 0 ? "text-destructive" : ""}>{money(r.profit)}</strong> },
        { key: "pct", label: "Margin %", csv: (r) => r.pct.toFixed(1), render: (r) => `${r.pct.toFixed(1)}%` },
      ]} />
      <p className="text-xs text-muted-foreground">Revenue uses linked customer orders. Unlinked programme volume has no booked revenue; the margin is provisional until the order link is complete.</p>
    </div>
  );
}
