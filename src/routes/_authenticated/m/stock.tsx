import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AlertTriangle, ArrowRightLeft, Tag, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/erp/page-header";
import { Field } from "@/components/erp/field";
import { DataTable, Panel, PrintButton, StatusBadge } from "@/components/erp/kit";
import { Barcode } from "@/components/erp/barcode";
import { lotsQuery } from "@/lib/queries";
import { daysBetween, fmtDate, m3, money } from "@/lib/calc";
import { LOW_STOCK_M3, YARDS } from "@/config/trade";
import { STATUS_LABEL } from "@/config/ports";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { APP } from "@/config/app";
import { pageHead } from "@/lib/head";

const transitQuery = queryOptions({
  queryKey: ["transit"],
  queryFn: async () => {
    const { data, error } = await supabase.from("shipments").select("id, reference, vessel, origin_port, destination_port, eta, status, purchase_orders!purchase_orders_shipment_id_fkey(number, purchase_order_lines(species, grade, volume_m3))").eq("direction", "import").neq("status", "delivered").order("eta");
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/m/stock")({
  head: () => pageHead("Container availability", "Container lots, direct-delivery locations, ageing and goods in transit."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(lotsQuery), context.queryClient.ensureQueryData(transitQuery)]),
  component: StockPage,
  errorComponent: () => <p className="text-destructive">Stock didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

const ALL = "__all";
type Lot = ReturnType<typeof useLots>[number];
function useLots() { return useSuspenseQuery(lotsQuery).data; }

function StockPage() {
  const me = useSession();
  const qc = useQueryClient();
  const lots = useLots();
  const { data: transit } = useSuspenseQuery(transitQuery);
  const editable = canWrite(me?.roles ?? [], "inventory_lots");
  const [sp, setSp] = useState(ALL), [yard, setYard] = useState(ALL), [st, setSt] = useState(ALL);
  const [move, setMove] = useState<{ lot: Lot; yard: string; bay: string } | null>(null);
  const [label, setLabel] = useState<Lot | null>(null);
  const species = Array.from(new Set(lots.map((l) => l.products?.species ?? ""))).filter(Boolean).sort();
  const rows = lots.filter((l) => (sp === ALL || l.products?.species === sp) && (yard === ALL || l.yard === yard) && (st === ALL || l.status === st));
  const free = (l: Lot) => Math.max(0, Number(l.volume_m3) - Number(l.allocated_m3));
  const bySpecies = species.map((s) => ({ s, free: lots.filter((l) => l.products?.species === s && l.qc_status !== "fail").reduce((sum, l) => sum + free(l), 0) }));
  const low = bySpecies.filter((x) => x.free < LOW_STOCK_M3);

  const doMove = useMutation({
    mutationFn: async (m: { id: string; yard: string; bay: string }) => {
      if (!m.bay.trim()) throw new Error("Enter the container or customer location.");
      const { error } = await supabase.from("inventory_lots").update({ yard: m.yard, yard_location: m.bay.trim().slice(0, 60) }).eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Lot moved"); setMove(null); void qc.invalidateQueries({ queryKey: ["lots"] }); }, onError: (e: Error) => toast.error(e.message),
  });

  const filterSel = (label: string, v: string, set: (x: string) => void, opts: string[], all: string) => (
    <Select value={v} onValueChange={set}><SelectTrigger className="w-44 rounded-full" aria-label={`Filter by ${label}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value={ALL}>{all}</SelectItem>{opts.map((o) => <SelectItem key={o} value={o}>{o.replace(/_/g, " ")}</SelectItem>)}</SelectContent></Select>
  );

  return (
    <div className="space-y-6">
      <PageHeader icon={Warehouse} title="Container availability" subtitle={`${m3(lots.reduce((s, l) => s + free(l), 0))} free across ${lots.length} lots`} />
      {low.length ? (
        <div className="flex items-start gap-3 rounded-3xl border border-destructive/40 bg-destructive/10 p-4" role="alert">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <p className="text-sm"><strong>Low programme availability</strong> (under {LOW_STOCK_M3} m³ free): {low.map((l) => `${l.s} ${m3(l.free)}`).join(" · ")}</p>
        </div>
      ) : null}
      <Tabs defaultValue="yard">
        <TabsList><TabsTrigger value="yard">Container programmes</TabsTrigger><TabsTrigger value="transit">Goods in transit ({transit.length})</TabsTrigger><TabsTrigger value="species">By species</TabsTrigger></TabsList>
        <TabsContent value="yard">
          <DataTable filename="stock-lots" rows={rows}
            toolbar={<>{filterSel("species", sp, setSp, species, "All species")}{filterSel("yard", yard, setYard, [...YARDS], "All locations")}{filterSel("status", st, setSt, ["in_stock", "reserved", "quarantine"], "Any status")}</>}
            cols={[
              { key: "lot_code", label: "Lot", className: "font-mono" },
              { key: "product", label: "Product", csv: (l) => `${l.products?.species} ${l.products?.grade}` },
              { key: "where", label: "Delivery location", csv: (l) => `${l.yard} · ${l.yard_location}` },
              { key: "volume_m3", label: "Volume m³", csv: (l) => Number(l.volume_m3) },
              { key: "free", label: "Free m³", csv: (l) => free(l) },
              { key: "age", label: "Age (days)", csv: (l) => daysBetween(l.received_at), render: (l) => { const d = daysBetween(l.received_at); return <span className={d > 90 ? "font-semibold text-destructive" : ""}>{d}</span>; } },
              { key: "qc", label: "QC", csv: (l) => l.qc_status, render: (l) => <StatusBadge status={l.qc_status} /> },
              { key: "status", label: "Status", render: (l) => <StatusBadge status={l.status} /> },
              { key: "actions", label: "Actions", csv: () => "", render: (l) => (
                <span className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setLabel(l)} aria-label={`Label for ${l.lot_code}`}><Tag /></Button>
                  {editable ? <Button size="sm" variant="ghost" onClick={() => setMove({ lot: l, yard: l.yard, bay: l.yard_location })} aria-label={`Move ${l.lot_code}`}><ArrowRightLeft /></Button> : null}
                </span>
              ) },
            ]} />
        </TabsContent>
        <TabsContent value="transit">
          <DataTable filename="goods-in-transit" rows={transit} cols={[
            { key: "reference", label: "Shipment", render: (s) => <Link to="/m/shipments/$id" params={{ id: s.id }} className="font-mono underline">{s.reference}</Link> },
            { key: "route", label: "Route", csv: (s) => `${s.origin_port} → ${s.destination_port}` },
            { key: "eta", label: "ETA", render: (s) => fmtDate(s.eta) },
            { key: "goods", label: "Goods", csv: (s) => s.purchase_orders.flatMap((p) => p.purchase_order_lines.map((l) => `${l.species} ${l.grade} ${l.volume_m3}m3`)).join("; ") || "Not on a PO" },
            { key: "vol", label: "m³", csv: (s) => s.purchase_orders.flatMap((p) => p.purchase_order_lines).reduce((a, l) => a + Number(l.volume_m3), 0) },
            { key: "status", label: "Status", render: (s) => <StatusBadge status={s.status} label={STATUS_LABEL[s.status]} /> },
          ]} />
        </TabsContent>
        <TabsContent value="species">
          <Panel title="Programme volume by species">
            <ul className="space-y-3">{bySpecies.map((x) => (
              <li key={x.s}><p className="flex justify-between text-sm"><span>{x.s}</span><span className={x.free < LOW_STOCK_M3 ? "font-semibold text-destructive" : ""}>{m3(x.free)}</span></p>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted"><div className="animate-fill-bar h-full rounded-full bg-oak" style={{ width: `${(x.free / Math.max(1, ...bySpecies.map((b) => b.free))) * 100}%` }} /></div></li>
            ))}</ul>
          </Panel>
        </TabsContent>
      </Tabs>

      <Dialog open={move !== null} onOpenChange={(o) => !o && setMove(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Move {move?.lot.lot_code}</DialogTitle></DialogHeader>
          {move ? <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Delivery location" id="mv-y"><Select value={move.yard} onValueChange={(v) => setMove({ ...move, yard: v })}><SelectTrigger id="mv-y"><SelectValue /></SelectTrigger><SelectContent>{YARDS.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Container / customer location" id="mv-b"><Input id="mv-b" maxLength={60} value={move.bay} onChange={(e) => setMove({ ...move, bay: e.target.value })} /></Field>
          </div> : null}
          <DialogFooter><Button variant="outline" onClick={() => setMove(null)}>Cancel</Button><Button onClick={() => move && doMove.mutate({ id: move.lot.id, yard: move.yard, bay: move.bay })}>Move lot</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={label !== null} onOpenChange={(o) => !o && setLabel(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Lot label</DialogTitle></DialogHeader>
          {label ? (
            <div className="print-area">
              <div className="mx-auto w-full max-w-sm rounded-xl border-2 border-black bg-white p-4 text-black">
                <p className="flex justify-between text-xs font-semibold uppercase"><span>{APP.name}</span><span>{label.yard} · {label.yard_location}</span></p>
                <p className="mt-1 font-mono text-2xl font-bold">{label.lot_code}</p>
                <p className="text-sm">{label.products?.species} · {label.products?.grade} · {label.products?.dimensions}</p>
                <p className="text-sm">{m3(Number(label.volume_m3))} · {label.pieces} pcs · MC {label.moisture_pct ?? "—"}% · QC {label.qc_status}</p>
                <div className="mt-2"><Barcode value={label.lot_code} /></div>
                <p className="text-center font-mono text-xs">{label.lot_code}</p>
                <p className="mt-1 text-[10px]">Received {fmtDate(label.received_at)} · cost {money(Number(label.unit_cost), "EUR", 2)}/m³</p>
              </div>
            </div>
          ) : null}
          <DialogFooter><PrintButton label="Print label" /></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
