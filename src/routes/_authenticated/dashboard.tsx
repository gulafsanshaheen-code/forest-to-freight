import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, Banknote, KanbanSquare, Percent, Ship, ShoppingCart, Warehouse } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { RouteMap } from "@/components/erp/route-map";
import { Kpi, Panel, StatusBadge } from "@/components/erp/kit";
import { BarsChart } from "@/components/erp/charts";
import { profitQuery } from "@/lib/profit";
import { ageBucket, AGE_BUCKETS, certState, daysBetween, fmtDate, m3, money, toGbp } from "@/lib/calc";
import { STAGES, STAGE_LABEL } from "@/config/deals";
import { STATUS_LABEL } from "@/config/ports";
import { COMPLIANCE_ITEMS, LOW_STOCK_M3 } from "@/config/trade";
import type { AppRole } from "@/config/app";
import { pageHead } from "@/lib/head";

const dashboardQuery = queryOptions({
  queryKey: ["dashboard"],
  queryFn: async () => {
    const [deals, orders, ships, lots, invoices, certs, items, reminders, dossiers, requests, jobs, claims] = await Promise.all([
      supabase.from("deals").select("value, stage"),
      supabase.from("sales_orders").select("id, status"),
      supabase.from("shipments").select("id, reference, vessel, origin_port, destination_port, origin_lat, origin_lng, dest_lat, dest_lng, eta, etd, status, progress, containers, ready_to_ship, direction").order("eta"),
      supabase.from("inventory_lots").select("volume_m3, allocated_m3, unit_cost, status, qc_status, products(species)"),
      supabase.from("invoices").select("amount, vat, currency, status, due_date, payments(amount)"),
      supabase.from("certificates").select("id, name, expires_at").order("expires_at"),
      supabase.from("compliance_items").select("shipment_id, item, required, status"),
      supabase.from("activities").select("id, notes, due_at, deal_id").eq("kind", "reminder").eq("done", false).order("due_at").limit(8),
      supabase.from('eudr_dossiers').select('id,status').limit(300),
      supabase.from('container_requests').select('id,status').limit(300),
      supabase.from('integration_jobs').select('id,status').limit(300),
      supabase.from('trade_claims').select('id,status,amount,currency').limit(300),
    ]);
    return { deals: deals.data ?? [], orders: orders.data ?? [], ships: ships.data ?? [], lots: lots.data ?? [], invoices: invoices.data ?? [], certs: certs.data ?? [], items: items.data ?? [], reminders: reminders.data ?? [], dossiers:dossiers.data??[],requests:requests.data??[],jobs:jobs.data??[],claims:claims.data??[] };
  },
});

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Dashboard", "Pipeline, orders, stock, cash and margins at a glance."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(dashboardQuery), context.queryClient.ensureQueryData(profitQuery)]),
  component: Dashboard,
  errorComponent: () => <p className="text-destructive">The dashboard didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

const has = (roles: AppRole[], ...r: AppRole[]) => r.some((x) => roles.includes(x));

function Dashboard() {
  const me = useSession();
  const roles = me?.roles ?? [];
  const { deals, orders, ships, lots, invoices, certs, items, reminders, dossiers,requests,jobs,claims } = useSuspenseQuery(dashboardQuery).data;
  const { data: profit } = useSuspenseQuery(profitQuery);
  const mgmt = has(roles, "admin", "management");

  const open = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const pipeline = open.reduce((s, d) => s + Number(d.value), 0);
  const openOrders = orders.filter((o) => o.status !== "delivered");
  const free = (l: (typeof lots)[number]) => Math.max(0, Number(l.volume_m3) - Number(l.allocated_m3));
  const stockValue = lots.filter((l) => l.qc_status !== "fail").reduce((s, l) => s + Number(l.volume_m3) * Number(l.unit_cost), 0);
  const inv = invoices.map((i) => ({ ...i, balance: toGbp(Number(i.amount) + Number(i.vat) - (i.payments ?? []).reduce((s, p) => s + Number(p.amount), 0), i.currency) })).filter((i) => i.balance > 0.005 && i.status !== "draft");
  const cashDue = inv.reduce((s, i) => s + i.balance, 0);
  const withProfit = profit.filter((p) => p.revenue > 0);
  const avgMargin = withProfit.length ? withProfit.reduce((s, p) => s + p.pct, 0) / withProfit.length : 0;
  const active = ships.filter((s) => s.status !== "delivered");

  const byStage = STAGES.map((s) => ({ stage: STAGE_LABEL[s], value: deals.filter((d) => d.stage === s).reduce((a, d) => a + Number(d.value), 0) }));
  const speciesMap = lots.reduce<Record<string, number>>((acc, l) => { const k = l.products?.species ?? "Other"; acc[k] = (acc[k] ?? 0) + free(l); return acc; }, {});
  const bySpecies = Object.entries(speciesMap).map(([species, v]) => ({ species: species.length > 14 ? `${species.slice(0, 13)}…` : species, m3: Math.round(v * 10) / 10 }));
  const ageing = AGE_BUCKETS.map((b) => ({ bucket: b, value: Math.round(inv.filter((i) => ageBucket(i.due_date) === b).reduce((s, i) => s + i.balance, 0)) }));
  const missingBy = items.reduce<Record<string, string[]>>((acc, i) => { if (i.required && i.status === "missing") (acc[i.shipment_id] ??= []).push(COMPLIANCE_ITEMS[i.item] ?? i.item); return acc; }, {});
  const atRisk = active.map((s) => {
    const reasons: string[] = [];
    if (s.eta && daysBetween(s.eta) > 0) reasons.push(`ETA passed ${daysBetween(s.eta)} days ago`);
    if (missingBy[s.id]?.length) reasons.push(`${missingBy[s.id]?.length} compliance item(s) missing`);
    if (s.status === "booked" && s.etd && daysBetween(s.etd) >= -7 && !s.ready_to_ship) reasons.push("Sails within 7 days, not ready to ship");
    return { s, reasons };
  }).filter((x) => x.reasons.length);
  const certAlerts = certs.filter((c) => certState(c.expires_at) !== "valid");
  const low = Object.entries(speciesMap).filter(([, v]) => v < LOW_STOCK_M3);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-oak-deep">Good day</p>
        <h1 className="mt-1 text-3xl font-semibold">{me?.name.split(" ")[0]}, here's the business today.</h1>
        <p className="mt-2 text-muted-foreground">Chile → Hamburg → direct customer delivery · EUR controlling</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {has(roles, "admin", "management", "sales") ? <Kpi label="Open pipeline" value={pipeline} format={(n) => money(n)} icon={KanbanSquare} note={`${open.length} open deals`} /> : null}
        {has(roles, "admin", "management", "sales", "accounts", "yard", "logistics") ? <Kpi label="Open orders" value={openOrders.length} format={(n) => Math.round(n).toString()} icon={ShoppingCart} note={`${orders.length} orders in total`} /> : null}
        {has(roles, "admin", "management", "yard", "logistics", "accounts") ? <Kpi label="Container goods value" value={stockValue} format={(n) => money(n)} icon={Warehouse} note={`${m3(lots.reduce((s, l) => s + free(l), 0))} programme volume`} /> : null}
        {has(roles, "admin", "management", "accounts") ? <Kpi label="Cash due" value={cashDue} format={(n) => money(n)} icon={Banknote} note={`${inv.length} unpaid invoices`} /> : null}
        {has(roles, "admin", "management", "accounts") ? <Kpi label="Average margin" value={avgMargin} format={(n) => `${n.toFixed(1)}%`} icon={Percent} note="Across shipments with sales" /> : null}
        {has(roles, "logistics", "yard") && !mgmt ? <Kpi label="Shipments in motion" value={active.length} format={(n) => Math.round(n).toString()} icon={Ship} note={`${atRisk.length} at risk`} /> : null}
      </div>
      {mgmt?<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Kpi label="Dossiers awaiting approval" value={dossiers.filter(d=>d.status!=='approved').length} format={n=>String(Math.round(n))}/><Kpi label="Binding requests" value={requests.filter(r=>r.status==='submitted').length} format={n=>String(Math.round(n))}/><Kpi label="Sync queue / errors" value={jobs.filter(j=>['queued','error','retry'].includes(j.status)).length} format={n=>String(Math.round(n))}/><Kpi label="Open claims" value={claims.filter(c=>c.status!=='closed').length} format={n=>String(Math.round(n))}/></div>:null}

      <div className="grid gap-6 xl:grid-cols-2">
        {has(roles, "admin", "management", "sales") ? <Panel title="Pipeline by stage"><BarsChart data={byStage} x="stage" y="value" format={(n) => money(n)} label="Pipeline value by stage" /></Panel> : null}
        {has(roles, "admin", "management", "accounts") ? <Panel title="Margin by shipment"><BarsChart data={withProfit.map((p) => ({ shipment: p.reference, pct: Math.round(p.pct * 10) / 10 }))} x="shipment" y="pct" format={(n) => `${n}%`} label="Margin % by shipment" signed /></Panel> : null}
        {has(roles, "admin", "management", "yard", "logistics", "sales") ? <Panel title="Container availability by species"><BarsChart data={bySpecies} x="species" y="m3" format={(n) => `${n} m³`} label="Container availability by species" /></Panel> : null}
        {has(roles, "admin", "management", "accounts") ? <Panel title="Receivables ageing (EUR)" action={<Link to="/m/invoices" className="text-sm underline">Invoices</Link>}><BarsChart data={ageing} x="bucket" y="value" format={(n) => money(n)} label="Receivables by age" /></Panel> : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {has(roles, "admin", "management", "logistics", "yard", "sales") ? (
          <Panel title="Shipments at risk" action={<Link to="/m/shipments" className="text-sm underline">All shipments</Link>}>
            {atRisk.length === 0 ? <p className="text-sm text-muted-foreground">Nothing at risk right now.</p> : (
              <ul className="space-y-3">{atRisk.map(({ s, reasons }) => (
                <li key={s.id}><Link to="/m/shipments/$id" params={{ id: s.id }} className="flex items-start gap-3 rounded-2xl border p-3 hover:bg-accent/40">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <span className="min-w-0"><span className="font-semibold">{s.reference}</span> · {s.origin_port} → {s.destination_port} <StatusBadge status={s.status} label={STATUS_LABEL[s.status]} /><br /><span className="text-xs text-muted-foreground">{reasons.join(" · ")}</span></span>
                </Link></li>
              ))}</ul>
            )}
          </Panel>
        ) : null}
        {has(roles, "admin", "management", "logistics", "yard") ? (
          <Panel title="Expiring certificates" action={<Link to="/m/$module" params={{ module: "compliance" }} className="text-sm underline">Compliance centre</Link>}>
            {certAlerts.length === 0 ? <p className="text-sm text-muted-foreground">No certificates expire in the next 30 days.</p> : (
              <ul className="space-y-2 text-sm">{certAlerts.map((c) => <li key={c.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{c.name}</span><span className="flex shrink-0 items-center gap-2">{fmtDate(c.expires_at)}<StatusBadge status={certState(c.expires_at)} /></span></li>)}</ul>
            )}
          </Panel>
        ) : null}
        {has(roles, "sales") && !mgmt ? (
          <Panel title="My open reminders">
            {reminders.length === 0 ? <p className="text-sm text-muted-foreground">No reminders due.</p> : <ul className="space-y-2 text-sm">{reminders.map((r) => <li key={r.id}>{r.deal_id ? <Link to="/m/leads/$id" params={{ id: r.deal_id }} className="underline">{r.notes}</Link> : r.notes} <span className="text-muted-foreground">· {r.due_at ? new Date(r.due_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : ""}</span></li>)}</ul>}
          </Panel>
        ) : null}
        {has(roles, "yard") && low.length ? (
          <Panel title="Low programme availability"><ul className="text-sm">{low.map(([s, v]) => <li key={s}>{s}: {m3(v)} free</li>)}</ul></Panel>
        ) : null}
      </div>

      {has(roles, "admin", "management", "logistics", "yard", "sales") ? (
        <section className="overflow-hidden rounded-3xl bg-burgundy p-6 text-cream" aria-labelledby="routes-h">
          <h2 id="routes-h" className="text-2xl font-semibold">Live routes</h2>
          <p className="text-sm text-cream/70">Chilean loading ports → Hamburg import hub → direct customer delivery.</p>
          <div className="mt-4 max-w-3xl"><RouteMap legs={active} /></div>
        </section>
      ) : null}
    </div>
  );
}
