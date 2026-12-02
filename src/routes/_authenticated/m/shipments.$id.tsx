import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Download, FileUp, PackageCheck, Plus, Save, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/erp/field";
import { Disclaimer, Panel, StatusBadge } from "@/components/erp/kit";
import { VoyageMap } from "@/components/erp/voyage-map";
import { productsQuery } from "@/lib/queries";
import { allocateLanded, CURRENCIES, fmtDate, fxToGbp, m3, money, progressByDates, volumeFromDims, type Basis } from "@/lib/calc";
import { PORTS, STATUS_LABEL } from "@/config/ports";
import { COMPLIANCE_ITEMS, COMPLIANCE_STATUSES, COST_KINDS, YARDS } from "@/config/trade";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { uploadEvidence, openEvidence } from "@/lib/storage";
import { pageHead } from "@/lib/head";
import {ShareDocument} from "@/components/erp/share-document";
import {CorrespondenceLink} from "@/components/erp/correspondence-link";

const shipmentQuery = (id: string) => queryOptions({
  queryKey: ["shipment", id],
  queryFn: async () => {
    const [s, ev, pos, lots, docs, costs, items] = await Promise.all([
      supabase.from("shipments").select("*").eq("id", id).maybeSingle(),
      supabase.from("shipment_events").select("*").eq("shipment_id", id).order("created_at"),
      supabase.from("purchase_orders").select("id, number, status, total, currency, companies(name), purchase_order_lines(species, grade, form, volume_m3, unit_price)").eq("shipment_id", id),
      supabase.from("inventory_lots").select("*, products(species, grade, dimensions)").eq("shipment_id", id).order("lot_code"),
      supabase.from("shipment_documents").select("*").eq("shipment_id", id).order("created_at", { ascending: false }),
      supabase.from("shipment_costs").select("*").eq("shipment_id", id).order("created_at"),
      supabase.from("compliance_items").select("*").eq("shipment_id", id).order("item"),
    ]);
    if (s.error) throw s.error;
    if (!s.data) throw notFound();
    return { s: s.data, events: ev.data ?? [], pos: pos.data ?? [], lots: lots.data ?? [], docs: docs.data ?? [], costs: costs.data ?? [], items: items.data ?? [] };
  },
});

export const Route = createFileRoute("/_authenticated/m/shipments/$id")({
  head: () => pageHead("Shipment", "Voyage, documents, landed cost, goods in and compliance for a shipment."),
  loader: ({ context, params }) => Promise.all([context.queryClient.ensureQueryData(shipmentQuery(params.id)), context.queryClient.ensureQueryData(productsQuery)]),
  component: ShipmentPage,
  errorComponent: () => <p className="text-destructive">This shipment didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>That shipment doesn't exist. <Link to="/m/shipments" className="underline">All shipments</Link></p>,
});

function ShipmentPage() {
  const { id } = Route.useParams();
  const me = useSession();
  const roles = me?.roles ?? [];
  const qc = useQueryClient();
  const { s, events, pos, lots, docs, costs, items } = useSuspenseQuery(shipmentQuery(id)).data;
  const { data: products } = useSuspenseQuery(productsQuery);
  const canShip = canWrite(roles, "shipments");
  const canCost = canWrite(roles, "shipment_costs");
  const canLots = canWrite(roles, "inventory_lots");
  const canComply = canWrite(roles, "compliance");
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["shipment", id] }); void qc.invalidateQueries({ queryKey: ["shipments"] }); void qc.invalidateQueries({ queryKey: ["lots"] }); };

  const [d, setD] = useState({ vessel: s.vessel ?? "", container_no: s.container_no ?? "", bill_of_lading: s.bill_of_lading ?? "", seal_no: s.seal_no ?? "", etd: s.etd ?? "", eta: s.eta ?? "", origin_port: s.origin_port, destination_port: s.destination_port });
  const saveDetails = useMutation({
    mutationFn: async () => {
      if (d.etd && d.eta && d.eta < d.etd) throw new Error("ETA must be on or after ETD.");
      const o = PORTS[d.origin_port], t = PORTS[d.destination_port];
      const { error } = await supabase.from("shipments").update({ ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v])), origin_port: d.origin_port, destination_port: d.destination_port, origin_lat: o?.lat ?? null, origin_lng: o?.lng ?? null, dest_lat: t?.lat ?? null, dest_lng: t?.lng ?? null }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Shipment saved"); refresh(); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't save."),
  });

  const byDates = progressByDates(s.etd, s.eta);
  const progress = s.status === "delivered" ? 100 : s.status === "booked" ? 0 : byDates ?? s.progress;
  const o = PORTS[s.origin_port], t = PORTS[s.destination_port];
  const missing = items.filter((i) => i.required && i.status === "missing");

  return (
    <div className="space-y-6">
      <Link to="/m/shipments" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Shipments</Link>
      <CorrespondenceLink container={id} {...(s.customer_id?{company:s.customer_id}:{})} {...(s.sales_order_id?{order:s.sales_order_id}:{})}/>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-oak-deep">{s.direction} · {s.containers} container{s.containers === 1 ? "" : "s"}</p>
          <h1 className="flex flex-wrap items-center gap-3 text-3xl font-semibold"><span>{s.reference}</span><StatusBadge status={s.status} label={STATUS_LABEL[s.status] ?? s.status} />{s.ready_to_ship ? <StatusBadge status="ready_to_ship" label="Ready to ship" /> : null}</h1>
          <p className="text-muted-foreground">{s.vessel ?? "Vessel TBC"} · {s.origin_port} → {s.destination_port} · ETD {fmtDate(s.etd)} · ETA {fmtDate(s.eta)}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm"><Link to="/m/$module" params={{module:"customs"}} className="underline">Customs milestones</Link><Link to="/m/$module" params={{module:"eudr"}} className="underline">EUDR dossier</Link><Link to="/m/$module" params={{module:"messages"}} className="underline">Correspondence</Link><Link to="/m/$module" params={{module:"letters-credit"}} className="underline">Letters of Credit</Link><Link to="/m/$module" params={{module:"claims"}} className="underline">Claims</Link></div>
      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="documents">Documents ({docs.length})</TabsTrigger><TabsTrigger value="costs">Costs</TabsTrigger><TabsTrigger value="goods">Goods receipt</TabsTrigger><TabsTrigger value="compliance">Compliance {missing.length ? `(${missing.length} missing)` : ""}</TabsTrigger></TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Panel title="Route">
              <VoyageMap from={s.origin_port} to={s.destination_port} a={o ?? null} b={t ?? null} progress={progress} />
              <p className="mt-2 text-sm text-muted-foreground">Ship position: {progress}% of the way, {byDates != null ? "based on today between ETD and ETA" : "from the recorded progress"}.</p>
            </Panel>
            <Panel title="Status timeline">
              <ol className="relative space-y-4 border-l pl-5">{events.map((e) => (
                <li key={e.id} className="relative"><span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-card bg-oak" aria-hidden />
                  <p className="text-sm font-semibold">{e.status === "ready_to_ship" ? "Ready to ship" : STATUS_LABEL[e.status] ?? e.status}</p>
                  <p className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}{e.note ? ` · ${e.note}` : ""}</p></li>
              ))}</ol>
            </Panel>
          </div>
          <Panel title="Details" action={canShip ? <Button size="sm" className="rounded-full" onClick={() => saveDetails.mutate()} disabled={saveDetails.isPending}><Save />Save</Button> : null}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {([["vessel", "Vessel"], ["container_no", "Container"], ["bill_of_lading", "Bill of lading"], ["seal_no", "Seal"]] as const).map(([k, label]) => (
                <Field key={k} label={label} id={`sd-${k}`}><Input id={`sd-${k}`} maxLength={60} value={d[k]} disabled={!canShip} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></Field>
              ))}
              <Field label="ETD" id="sd-etd"><Input id="sd-etd" type="date" value={d.etd} disabled={!canShip} onChange={(e) => setD({ ...d, etd: e.target.value })} /></Field>
              <Field label="ETA" id="sd-eta"><Input id="sd-eta" type="date" value={d.eta} disabled={!canShip} onChange={(e) => setD({ ...d, eta: e.target.value })} /></Field>
              {([["origin_port", "Origin port"], ["destination_port", "Destination port"]] as const).map(([k, label]) => (
                <Field key={k} label={label} id={`sd-${k}`}><Select value={d[k]} onValueChange={(v) => setD({ ...d, [k]: v })} disabled={!canShip}><SelectTrigger id={`sd-${k}`}><SelectValue /></SelectTrigger><SelectContent>{Object.keys(PORTS).map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></Field>
              ))}
            </div>
          </Panel>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Linked purchase orders">
              {pos.length === 0 ? <p className="text-sm text-muted-foreground">No POs linked. Link one from the purchase order page.</p> : (
                <ul className="space-y-2">{pos.map((p) => <li key={p.id}><Link to="/m/purchasing/$id" params={{ id: p.id }} className="flex justify-between gap-2 rounded-2xl border p-3 hover:bg-accent/40"><span><span className="font-mono">{p.number}</span> · {p.companies?.name}</span><span className="flex items-center gap-2">{money(Number(p.total), p.currency)}<StatusBadge status={p.status} /></span></Link></li>)}</ul>
              )}
            </Panel>
            <Panel title="Lots on this shipment">
              {lots.length === 0 ? <p className="text-sm text-muted-foreground">No lots yet — receive goods in the Goods receipt tab.</p> : (
                <ul className="space-y-2">{lots.map((l) => <li key={l.id} className="flex justify-between gap-2 rounded-2xl border p-3 text-sm"><span><span className="font-mono">{l.lot_code}</span> · {l.products?.species} {l.products?.grade}</span><span className="flex items-center gap-2">{m3(Number(l.volume_m3))}<StatusBadge status={l.qc_status} /></span></li>)}</ul>
              )}
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="documents"><DocumentsTab shipmentId={id} docs={docs} canEdit={canShip} onChange={refresh} /></TabsContent>
        <TabsContent value="costs"><CostsTab s={s} costs={costs} lots={lots} canEdit={canCost} onChange={refresh} /></TabsContent>
        <TabsContent value="goods"><GoodsInTab s={s} lots={lots} pos={pos} products={products} canEdit={canLots} canShip={canShip} onChange={refresh} /></TabsContent>
        <TabsContent value="compliance"><ComplianceTab s={s} items={items} canEdit={canComply} isAdmin={roles.includes("admin")} canShip={canShip} onChange={refresh} /></TabsContent>
      </Tabs>
    </div>
  );
}

type Data = ReturnType<typeof useShipmentData>;
function useShipmentData(id: string) { return useSuspenseQuery(shipmentQuery(id)).data; }

function DocumentsTab({ shipmentId, docs, canEdit, onChange }: { shipmentId: string; docs: Data["docs"]; canEdit: boolean; onChange: () => void }) {
  const me = useSession();
  const [kind, setKind] = useState("Bill of lading");
  const up = useMutation({
    mutationFn: async (file: File) => {
      const path = await uploadEvidence(`shipments/${shipmentId}`, file);
      const { error } = await supabase.from("shipment_documents").insert({ shipment_id: shipmentId, name: file.name.slice(0, 200), kind, storage_path: path, user_id: me?.id ?? null });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Document uploaded"); onChange(); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Upload failed."),
  });
  const del = useMutation({
    mutationFn: async (doc: Data["docs"][number]) => { await supabase.storage.from("compliance").remove([doc.storage_path]); const { error } = await supabase.from("shipment_documents").delete().eq("id", doc.id); if (error) throw error; },
    onSuccess: () => { toast.success("Removed"); onChange(); },
  });
  return (
    <Panel title="Documents" action={canEdit ? (
      <div className="flex flex-wrap items-center gap-2">
        <Select value={kind} onValueChange={setKind}><SelectTrigger className="w-44" aria-label="Document type"><SelectValue /></SelectTrigger><SelectContent>{["Bill of lading", "Commercial invoice", "Neutral packing list", "Phytosanitary certificate", "Certificate of origin", "Import VAT assessment", "Customs entry", "Other"].map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-within:ring-3 focus-within:ring-ring"><FileUp className="h-4 w-4" />{up.isPending ? "Uploading…" : "Upload file"}<input type="file" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) up.mutate(f); e.target.value = ""; }} /></label>
      </div>) : null}>
      {docs.length === 0 ? <p className="text-sm text-muted-foreground">No documents yet.</p> : (
        <ul className="divide-y">{docs.map((doc) => (
          <li key={doc.id} className="flex items-center justify-between gap-2 py-3 text-sm">
            <span className="min-w-0 truncate"><strong>{doc.kind}</strong> · {doc.name} · {fmtDate(doc.created_at)}</span>
            <span className="flex shrink-0 gap-1"><Button size="sm" variant="outline" className="rounded-full" onClick={() => void openEvidence(doc.storage_path)}><Download />Open</Button>{canEdit?<ShareDocument document={doc.id}/>:null}{canEdit ? <Button size="icon" variant="ghost" aria-label={`Delete ${doc.name}`} onClick={() => del.mutate(doc)}><Trash2 /></Button> : null}</span>
          </li>
        ))}</ul>
      )}
    </Panel>
  );
}

function CostsTab({ s, costs, lots, canEdit, onChange }: { s: Data["s"]; costs: Data["costs"]; lots: Data["lots"]; canEdit: boolean; onChange: () => void }) {
  const [n, setN] = useState({ kind: "Ocean freight", amount: "", currency: "EUR", description: "" });
  const basis = (s.allocation_basis as Basis) ?? "volume";
  const totalGbp = costs.reduce((sum, c) => sum + Number(c.amount) * Number(c.fx_to_eur), 0);
  const alloc = allocateLanded(lots.map((l) => ({ id: l.id, volume_m3: Number(l.volume_m3), weight_kg: Number(l.weight_kg), unit_cost: Number(l.unit_cost) })), totalGbp, basis);
  const max = Math.max(1, ...alloc.map((a) => a.after));
  const add = useMutation({
    mutationFn: async () => {
      const amt = Number(n.amount); if (!(amt > 0)) throw new Error("Enter an amount above 0.");
      const { error } = await supabase.from("shipment_costs").insert({ shipment_id: s.id, kind: n.kind, amount: amt, currency: n.currency, fx_to_eur: fxToGbp(n.currency), description: n.description.trim().slice(0, 200) || null });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Cost added"); setN({ ...n, amount: "", description: "" }); onChange(); }, onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({ mutationFn: async (cid: string) => { const { error } = await supabase.from("shipment_costs").delete().eq("id", cid); if (error) throw error; }, onSuccess: onChange });
  const setBasis = useMutation({
    mutationFn: async (b: string) => { const { error } = await supabase.from("shipments").update({ allocation_basis: b }).eq("id", s.id); if (error) throw error; },
    onSuccess: onChange, onError: () => toast.error("Only logistics or admin can change the basis."),
  });
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title={`Landed costs · ${money(totalGbp)}`}>
        {canEdit ? (
          <form className="mb-4 grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)_6rem_auto]" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
            <Select value={n.kind} onValueChange={(v) => setN({ ...n, kind: v })}><SelectTrigger aria-label="Cost type"><SelectValue /></SelectTrigger><SelectContent>{COST_KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select>
            <Input aria-label="Amount" type="number" min={0} step="0.01" placeholder="Amount" value={n.amount} onChange={(e) => setN({ ...n, amount: e.target.value })} />
            <Select value={n.currency} onValueChange={(v) => setN({ ...n, currency: v })}><SelectTrigger aria-label="Cost currency"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
            <Button type="submit" disabled={add.isPending}><Plus />Add</Button>
          </form>
        ) : null}
        <ul className="divide-y text-sm">{costs.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 py-2"><span>{c.kind}{c.description ? ` · ${c.description}` : ""}</span><span className="flex items-center gap-2 tabular-nums">{money(Number(c.amount), c.currency, 2)}{c.currency !== "EUR" ? <span className="text-xs text-muted-foreground">= {money(Number(c.amount) * Number(c.fx_to_eur), "EUR", 2)}</span> : null}{canEdit ? <Button size="icon" variant="ghost" aria-label={`Delete ${c.kind} cost`} onClick={() => del.mutate(c.id)}><Trash2 /></Button> : null}</span></li>
        ))}{costs.length === 0 ? <li className="py-4 text-muted-foreground">No costs yet.</li> : null}</ul>
      </Panel>
      <Panel title="Unit cost per m³ — before and after" action={
        <Select value={basis} onValueChange={(b) => setBasis.mutate(b)}><SelectTrigger className="w-40 rounded-full" aria-label="Allocate costs by"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="volume">By volume</SelectItem><SelectItem value="weight">By weight</SelectItem><SelectItem value="value">By value</SelectItem></SelectContent></Select>
      }>
        {lots.length === 0 ? <p className="text-sm text-muted-foreground">Receive lots first; costs are then spread across them.</p> : (
          <ul className="space-y-4">{alloc.map((a) => {
            const lot = lots.find((l) => l.id === a.id);
            return (
              <li key={a.id}>
                <p className="flex justify-between text-sm"><span className="font-mono">{lot?.lot_code}</span><span className="text-muted-foreground">+{money(a.allocated)} allocated</span></p>
                <div className="mt-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs"><span className="w-12">Before</span><div className="h-3 flex-1 overflow-hidden rounded-full bg-muted"><div className="animate-fill-bar h-full rounded-full bg-primary/60" style={{ width: `${(a.before / max) * 100}%` }} /></div><span className="w-20 text-right tabular-nums">{money(a.before, "EUR", 2)}</span></div>
                  <div className="flex items-center gap-2 text-xs"><span className="w-12">After</span><div className="h-3 flex-1 overflow-hidden rounded-full bg-muted"><div className="animate-fill-bar h-full rounded-full bg-oak" style={{ width: `${(a.after / max) * 100}%`, animationDelay: "200ms" }} /></div><span className="w-20 text-right font-semibold tabular-nums">{money(a.after, "EUR", 2)}</span></div>
                </div>
              </li>
            );
          })}</ul>
        )}
      </Panel>
    </div>
  );
}

function GoodsInTab({ s, lots, pos, products, canEdit, canShip, onChange }: { s: Data["s"]; lots: Data["lots"]; pos: Data["pos"]; products: { id: string; species: string; grade: string; sku: string }[]; canEdit: boolean; canShip: boolean; onChange: () => void }) {
  const blank = { product_id: "", lot_code: `LOT-${Math.floor(30000 + Math.random() * 60000)}`, length_mm: "4800", width_mm: "100", thickness_mm: "47", pieces: "", moisture_pct: "18", yard: "Direct customer delivery", yard_location: "", qc_status: "pass", unit_cost: "" };
  const [f, setF] = useState(blank);
  const vol = volumeFromDims(Number(f.length_mm), Number(f.width_mm), Number(f.thickness_mm), Number(f.pieces));
  const poLines = pos.flatMap((p) => p.purchase_order_lines);
  const add = useMutation({
    mutationFn: async () => {
      if (!f.product_id) throw new Error("Choose the product.");
      if (!/^[A-Za-z0-9-]{3,30}$/.test(f.lot_code)) throw new Error("Lot code: 3–30 letters, numbers or dashes.");
      if (!(vol.m3 > 0)) throw new Error("Enter dimensions and pieces.");
      if (!f.yard_location.trim()) throw new Error("Enter the container or customer location.");
      const m = Number(f.moisture_pct); if (!(m >= 0 && m <= 60)) throw new Error("Moisture must be 0–60%.");
      const { error } = await supabase.from("inventory_lots").insert({
        lot_code: f.lot_code.toUpperCase(), product_id: f.product_id, shipment_id: s.id, volume_m3: vol.m3, pieces: Number(f.pieces), length_mm: Number(f.length_mm), width_mm: Number(f.width_mm), thickness_mm: Number(f.thickness_mm),
        moisture_pct: m, yard: f.yard, yard_location: f.yard_location.trim().slice(0, 60), qc_status: f.qc_status, status: f.qc_status === "fail" ? "quarantine" : "in_stock", unit_cost: Number(f.unit_cost) || 0, weight_kg: Math.round(vol.m3 * 480), received_at: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Lot booked in"); setF({ ...blank, lot_code: `LOT-${Math.floor(30000 + Math.random() * 60000)}` }); onChange(); },
    onError: (e: Error & { code?: string }) => toast.error(e.code === "23505" ? "That lot code already exists." : e.message.length < 90 ? e.message : "Couldn't book the lot in."),
  });
  const qc = useMutation({
    mutationFn: async (a: { id: string; qc: string }) => { const { error } = await supabase.from("inventory_lots").update({ qc_status: a.qc, status: a.qc === "fail" ? "quarantine" : "in_stock" }).eq("id", a.id); if (error) throw error; },
    onSuccess: onChange, onError: () => toast.error("Couldn't update quality check."),
  });
  const receive = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("shipments").update({ status: "delivered", progress: 100 }).eq("id", s.id); if (error) throw error;
      for (const p of pos) await supabase.from("purchase_orders").update({ status: "received" }).eq("id", p.id);
    },
    onSuccess: () => { toast.success("Shipment received"); onChange(); }, onError: () => toast.error("Couldn't mark received."),
  });
  return (
    <div className="space-y-6">
      {canShip && s.status !== "delivered" ? <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border bg-accent/30 p-4"><p className="text-sm">Confirm direct customer receipt of each container lot, then mark delivered. Linked POs move to Received.</p><Button className="rounded-full" onClick={() => receive.mutate()}><PackageCheck />Mark shipment received</Button></div> : null}
      {poLines.length ? <Panel title="Expected from POs"><ul className="text-sm">{poLines.map((l, i) => <li key={i}>{l.species} {l.grade} · {l.form} · {m3(Number(l.volume_m3))}</li>)}</ul></Panel> : null}
      {canEdit ? (
        <Panel title="Book in a lot">
          <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => { e.preventDefault(); add.mutate(); }} noValidate>
            <div className="sm:col-span-2"><Field label="Product (species, grade)" id="gi-p"><Select value={f.product_id} onValueChange={(v) => setF({ ...f, product_id: v })}><SelectTrigger id="gi-p"><SelectValue placeholder="Choose" /></SelectTrigger><SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.species} · {p.grade} · {p.sku}</SelectItem>)}</SelectContent></Select></Field></div>
            <Field label="Lot code" id="gi-code"><Input id="gi-code" value={f.lot_code} maxLength={30} onChange={(e) => setF({ ...f, lot_code: e.target.value })} /></Field>
            <Field label="Purchase cost EUR/m³" id="gi-cost"><Input id="gi-cost" type="number" min={0} value={f.unit_cost} onChange={(e) => setF({ ...f, unit_cost: e.target.value })} /></Field>
            {([["length_mm", "Length mm"], ["width_mm", "Width mm"], ["thickness_mm", "Thickness mm"], ["pieces", "Pieces"]] as const).map(([k, l]) => <Field key={k} label={l} id={`gi-${k}`}><Input id={`gi-${k}`} type="number" min={0} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
            <Field label="Moisture %" id="gi-m"><Input id="gi-m" type="number" min={0} max={60} value={f.moisture_pct} onChange={(e) => setF({ ...f, moisture_pct: e.target.value })} /></Field>
            <Field label="Delivery location" id="gi-y"><Select value={f.yard} onValueChange={(v) => setF({ ...f, yard: v })}><SelectTrigger id="gi-y"><SelectValue /></SelectTrigger><SelectContent>{YARDS.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Container / customer location" id="gi-bay"><Input id="gi-bay" maxLength={60} placeholder="Customer unloading area" value={f.yard_location} onChange={(e) => setF({ ...f, yard_location: e.target.value })} /></Field>
            <Field label="Quality check" id="gi-qc"><Select value={f.qc_status} onValueChange={(v) => setF({ ...f, qc_status: v })}><SelectTrigger id="gi-qc"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pass">Pass</SelectItem><SelectItem value="fail">Fail (quarantine)</SelectItem><SelectItem value="pending">Pending</SelectItem></SelectContent></Select></Field>
            <div className="flex items-end justify-between gap-2 sm:col-span-2 lg:col-span-4"><p className="text-sm">Volume: <strong>{m3(vol.m3)}</strong> · {vol.cuft} ft³</p><Button type="submit" disabled={add.isPending}><Plus />Book lot in</Button></div>
          </form>
        </Panel>
      ) : null}
      <Panel title="Confirm lots and quality">
        {lots.length === 0 ? <p className="text-sm text-muted-foreground">No lots yet.</p> : (
          <ul className="divide-y text-sm">{lots.map((l) => (
            <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3">
              <span className="min-w-0"><span className="font-mono">{l.lot_code}</span> · {l.products?.species} {l.products?.grade} · {m3(Number(l.volume_m3))} · {l.pieces} pcs · {l.moisture_pct ?? "—"}% MC · {l.yard} {l.yard_location}</span>
              {canEdit ? <span className="flex gap-1"><Button size="sm" variant={l.qc_status === "pass" ? "default" : "outline"} className="rounded-full" aria-pressed={l.qc_status === "pass"} onClick={() => qc.mutate({ id: l.id, qc: "pass" })}>Pass</Button><Button size="sm" variant={l.qc_status === "fail" ? "destructive" : "outline"} className="rounded-full" aria-pressed={l.qc_status === "fail"} onClick={() => qc.mutate({ id: l.id, qc: "fail" })}>Fail</Button></span> : <StatusBadge status={l.qc_status} />}
            </li>
          ))}</ul>
        )}
      </Panel>
    </div>
  );
}

function ComplianceTab({ s, items, canEdit, isAdmin, canShip, onChange }: { s: Data["s"]; items: Data["items"]; canEdit: boolean; isAdmin: boolean; canShip: boolean; onChange: () => void }) {
  const [override, setOverride] = useState<string | null>(null);
  const missing = items.filter((i) => i.required && i.status === "missing");
  const set = useMutation({
    mutationFn: async (a: { id: string; patch: { status?: string; required?: boolean; note?: string | null; storage_path?: string } }) => { const { error } = await supabase.from("compliance_items").update({ ...a.patch, updated_at: new Date().toISOString() }).eq("id", a.id); if (error) throw error; },
    onSuccess: onChange, onError: () => toast.error("Couldn't update the checklist."),
  });
  const upload = useMutation({
    mutationFn: async (a: { id: string; file: File }) => { const path = await uploadEvidence(`checklists/${s.id}`, a.file); const { error } = await supabase.from("compliance_items").update({ storage_path: path, status: "pending" }).eq("id", a.id); if (error) throw error; },
    onSuccess: () => { toast.success("Evidence uploaded — review and mark complete"); onChange(); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Upload failed."),
  });
  const ready = useMutation({
    mutationFn: async (a: { on: boolean; reason?: string }) => {
      const { error } = await supabase.from("shipments").update({ ready_to_ship: a.on, ready_override_reason: a.reason ?? null }).eq("id", s.id);
      if (error) throw error;
    },
    onSuccess: (_d, a) => { toast.success(a.on ? "Marked ready to ship" : "Ready to ship cleared"); setOverride(null); onChange(); },
    onError: (e: Error) => toast.error(e.message.length < 140 ? e.message : "Couldn't mark ready."),
  });
  return (
    <div className="space-y-4">
      <Disclaimer />
      <Panel title="Shipment checklist" action={canShip ? (
        s.ready_to_ship ? <Button size="sm" variant="outline" className="rounded-full" onClick={() => ready.mutate({ on: false })}>Clear ready to ship</Button>
          : missing.length === 0 ? <Button size="sm" className="rounded-full" onClick={() => ready.mutate({ on: true })}><ShieldCheck />Mark ready to ship</Button>
          : isAdmin ? <Button size="sm" variant="destructive" className="rounded-full" onClick={() => setOverride("")}><ShieldAlert />Override and mark ready</Button>
          : <span className="text-xs font-semibold text-destructive">{missing.length} required item{missing.length === 1 ? "" : "s"} missing — can't mark ready</span>
      ) : null}>
        {s.ready_override_reason ? <p className="mb-3 rounded-2xl bg-destructive/10 p-3 text-sm">Admin override: {s.ready_override_reason}</p> : null}
        <ul className="divide-y">{items.map((i) => (
          <li key={i.id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0"><p className="font-medium">{COMPLIANCE_ITEMS[i.item] ?? i.item} {i.required ? "" : <span className="text-xs text-muted-foreground">(not required)</span>}</p>{i.storage_path ? <button className="text-xs underline" onClick={() => void openEvidence(i.storage_path ?? "")}>Open evidence</button> : null}</div>
            <div className="flex flex-wrap items-center gap-2">
              {canEdit ? <>
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={i.required} onChange={(e) => set.mutate({ id: i.id, patch: { required: e.target.checked } })} />Required</label>
                <Select value={i.status} onValueChange={(v) => set.mutate({ id: i.id, patch: { status: v } })}><SelectTrigger className="w-32" aria-label={`${COMPLIANCE_ITEMS[i.item]} status`}><SelectValue /></SelectTrigger><SelectContent>{COMPLIANCE_STATUSES.map((st) => <SelectItem key={st} value={st} className="capitalize">{st}</SelectItem>)}</SelectContent></Select>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs focus-within:ring-3 focus-within:ring-ring"><FileUp className="h-3.5 w-3.5" />Upload<input type="file" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate({ id: i.id, file: f }); e.target.value = ""; }} /></label>
              </> : <StatusBadge status={i.status} />}
            </div>
          </li>
        ))}</ul>
      </Panel>
      <Dialog open={override !== null} onOpenChange={(o) => !o && setOverride(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Override missing items</DialogTitle></DialogHeader>
          <p className="text-sm">Missing: {missing.map((m) => COMPLIANCE_ITEMS[m.item] ?? m.item).join(", ")}. Your reason is logged with your name and the time.</p>
          <Field label="Reason" id="ov-reason"><Textarea id="ov-reason" rows={3} maxLength={500} value={override ?? ""} onChange={(e) => setOverride(e.target.value)} /></Field>
          <DialogFooter><Button variant="outline" onClick={() => setOverride(null)}>Cancel</Button><Button variant="destructive" disabled={(override ?? "").trim().length < 10 || ready.isPending} onClick={() => ready.mutate({ on: true, reason: (override ?? "").trim() })}>Override and mark ready</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
