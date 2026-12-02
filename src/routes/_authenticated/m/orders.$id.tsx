import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ClipboardList, PackagePlus, Receipt } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field } from "@/components/erp/field";
import { Panel, PrintButton, StatusBadge } from "@/components/erp/kit";
import { LogoMark } from "@/components/brand/illustrations";
import { companiesQuery, lotsQuery } from "@/lib/queries";
import { addDays, convert, CURRENCIES, docNumber, fmtDate, invoiceAmounts, m3, money } from "@/lib/calc";
import { canWrite } from "@/config/modules";
import { APP } from "@/config/app";
import { SELLER } from "@/config/trade";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";
import {CorrespondenceLink} from "@/components/erp/correspondence-link";

const STATUSES = ["confirmed", "picking", "dispatched", "delivered"] as const;
const orderQuery = (id: string) => queryOptions({
  queryKey: ["order", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("sales_orders")
      .select("*, companies(name, country, payment_terms_days), quotes(number, payment_terms_days), sales_order_lines(*, lot_allocations(id, volume_m3, inventory_lots(lot_code, yard, yard_location, pieces, products(dimensions))), purchase_order_lines(purchase_orders(id, number))), invoices(id, number, status)")
      .eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) throw notFound();
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/m/orders/$id")({
  head: () => pageHead("Sales order", "Order lines, stock allocation, purchasing and dispatch."),
  loader: ({ context, params }) => Promise.all([context.queryClient.ensureQueryData(orderQuery(params.id)), context.queryClient.ensureQueryData(companiesQuery), context.queryClient.ensureQueryData(lotsQuery)]),
  component: OrderPage,
  errorComponent: () => <p className="text-destructive">This order didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>That order doesn't exist. <Link to="/m/orders" className="underline">All orders</Link></p>,
});

function OrderPage() {
  const { id } = Route.useParams();
  const me = useSession();
  const roles = me?.roles ?? [];
  const qc = useQueryClient();
  const o = useSuspenseQuery(orderQuery(id)).data;
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const { data: lots } = useSuspenseQuery(lotsQuery);
  const lines = o.sales_order_lines;
  const short = lines.filter((l) => l.needs_purchasing && l.purchase_order_lines.length === 0);
  const [poOpen, setPoOpen] = useState(false);
  const [po, setPo] = useState<Record<string, { supplier: string; price: string }>>({});
  const [invOpen, setInvOpen] = useState(false);
  const [invCur, setInvCur] = useState(o.currency);
  const [alloc, setAlloc] = useState<{ line: string; lot: string; vol: string } | null>(null);
  const refresh = () => { for (const k of [["order", id], ["orders"], ["lots"], ["pos"], ["invoices"]]) void qc.invalidateQueries({ queryKey: k }); };
  const suppliers = companies.filter((c) => c.kind === "supplier" || c.kind === "both");
  const net = convert(Number(o.total), o.currency, invCur);
  const inv = invoiceAmounts(net, o.companies?.country);
  const terms = o.quotes?.payment_terms_days ?? o.companies?.payment_terms_days ?? 30;

  const status = useMutation({
    mutationFn: async (s: string) => { const { error } = await supabase.from("sales_orders").update({ status: s }).eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Status updated"); refresh(); }, onError: () => toast.error("Your role can't change this order."),
  });
  const makePos = useMutation({
    mutationFn: async () => {
      const groups = new Map<string, typeof short>();
      for (const l of short) {
        const sup = po[l.id]?.supplier; if (!sup) throw new Error("Choose a supplier for every short line.");
        groups.set(sup, [...(groups.get(sup) ?? []), l]);
      }
      const created: string[] = [];
      for (const [supplier, ls] of groups) {
        const rows = ls.map((l) => ({ l, vol: Number(l.volume_m3) - Number(l.allocated_m3), price: Number(po[l.id]?.price) || 0 }));
        const total = rows.reduce((s, r) => s + r.vol * r.price, 0);
        const number = docNumber("PO");
        const { data: p, error } = await supabase.from("purchase_orders").insert({ number, supplier_id: supplier, status: "draft", currency: "USD", total, sales_order_id: id }).select("id").single();
        if (error) throw error;
        const ins = await supabase.from("purchase_order_lines").insert(rows.map((r) => ({ purchase_order_id: p.id, sales_order_line_id: r.l.id, species: r.l.species, grade: r.l.grade, form: r.l.form, volume_m3: Math.round(r.vol * 1000) / 1000, unit_price: r.price })));
        if (ins.error) throw ins.error;
        created.push(number);
      }
      return created;
    },
    onSuccess: (n) => { toast.success(`Created ${n.join(", ")}`); setPoOpen(false); refresh(); },
    onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't create purchase orders."),
  });
  const invoice = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("invoices").insert({ number: docNumber("INV"), company_id: o.company_id, sales_order_id: id, status: "sent", amount: inv.net, vat: inv.vat, vat_rate: inv.rate, currency: invCur, issued_at: addDays(0), due_date: addDays(terms) });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Invoice created"); setInvOpen(false); refresh(); }, onError: () => toast.error("Couldn't create the invoice."),
  });
  const allocate = useMutation({
    mutationFn: async (a: { line: string; lot: string; vol: number }) => { const { error } = await supabase.rpc("allocate_lot", { _line_id: a.line, _lot_id: a.lot, _volume: a.vol }); if (error) throw error; },
    onSuccess: () => { toast.success("Stock allocated"); setAlloc(null); refresh(); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't allocate."),
  });
  const allocLine = lines.find((l) => l.id === alloc?.line);
  const freeLots = allocLine ? lots.filter((l) => l.products?.species.toLowerCase() === allocLine.species.toLowerCase() && l.qc_status !== "fail" && Number(l.volume_m3) - Number(l.allocated_m3) > 0 && l.status !== "quarantine") : [];

  const docLines = lines.flatMap((l) => l.lot_allocations.length ? l.lot_allocations.map((a) => ({ key: a.id, species: l.species, grade: l.grade, form: l.form, lot: a.inventory_lots?.lot_code ?? "—", where: `${a.inventory_lots?.yard ?? ""} · ${a.inventory_lots?.yard_location ?? ""}`, dims: a.inventory_lots?.products?.dimensions ?? "", pieces: a.inventory_lots && Number(a.inventory_lots.pieces) ? Math.round((Number(a.volume_m3) / Math.max(0.001, Number(l.volume_m3))) * Number(a.inventory_lots.pieces)) : 0, vol: Number(a.volume_m3) }))
    : [{ key: l.id, species: l.species, grade: l.grade, form: l.form, lot: "Not yet allocated", where: "", dims: "", pieces: 0, vol: Number(l.volume_m3) }]);

  return (
    <div className="space-y-6">
      <Link to="/m/orders" className="no-print inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Sales orders</Link>
      <CorrespondenceLink company={o.company_id} order={id}/>
      <div className="no-print grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-3 text-3xl font-semibold"><span className="font-mono">{o.number}</span><StatusBadge status={o.status} /></h1>
          <p className="text-muted-foreground">{o.companies?.name} · {o.incoterm} · {money(Number(o.total), o.currency)}{o.quotes ? ` · from ${o.quotes.number}` : ""}</p>
        </div>
        <Select value={o.status} onValueChange={(s) => status.mutate(s)} disabled={!canWrite(roles, "sales_orders")}>
          <SelectTrigger className="w-40 rounded-full" aria-label="Order status"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="no-print">
        <Panel title="Lines and stock allocation" action={
          <div className="flex flex-wrap gap-2">
            {short.length && canWrite(roles, "purchase_orders") ? <Button size="sm" className="rounded-full" onClick={() => setPoOpen(true)}><ClipboardList />Create POs for shortfall</Button> : null}
            {canWrite(roles, "invoices") ? <><Button size="sm" variant="outline" className="rounded-full" onClick={() => setInvOpen(true)}><Receipt />Create invoice</Button><Button size="sm" variant="outline" onClick={async()=>{const r=await supabase.rpc('create_payment_schedule',{_order_id:id});if(r.error)toast.error(r.error.message);else{toast.success('40/60 invoices created');refresh()}}}>40/60 schedule</Button><Button asChild variant="outline" size="sm"><Link to="/m/invoices">Manage invoices</Link></Button></> : null}
          </div>
        }>
          <ul className="space-y-3">
            {lines.map((l) => {
              const pct = Number(l.volume_m3) ? (Number(l.allocated_m3) / Number(l.volume_m3)) * 100 : 0;
              const pos = l.purchase_order_lines.map((p) => p.purchase_orders).filter((p): p is { id: string; number: string } => !!p);
              return (
                <li key={l.id} className="rounded-2xl border p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <div className="min-w-0"><p className="font-semibold">{l.species} {l.grade} · {l.form}</p><p className="text-sm text-muted-foreground">{m3(Number(l.volume_m3))} at {money(Number(l.unit_price), l.currency, 2)}/m³</p></div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {l.needs_purchasing ? <StatusBadge status="missing" label={`Needs purchasing · ${m3(Number(l.volume_m3) - Number(l.allocated_m3))}`} /> : <StatusBadge status="complete" label="Fully allocated" />}
                      {pos.map((p) => <Link key={p.id} to="/m/purchasing/$id" params={{ id: p.id }} className="text-xs font-semibold underline">{p.number}</Link>)}
                      {l.needs_purchasing && canWrite(roles, "sales_orders") ? <Button size="sm" variant="outline" className="rounded-full" onClick={() => setAlloc({ line: l.id, lot: "", vol: "" })}><PackagePlus />Allocate lot</Button> : null}
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="animate-fill-bar h-full rounded-full bg-oak" style={{ width: `${Math.min(100, pct)}%` }} /></div>
                  {l.lot_allocations.length ? <p className="mt-2 text-xs text-muted-foreground">Lots: {l.lot_allocations.map((a) => `${a.inventory_lots?.lot_code} (${m3(Number(a.volume_m3))})`).join(", ")}</p> : null}
                </li>
              );
            })}
          </ul>
          {o.invoices.length ? <p className="mt-4 text-sm">Invoices: {o.invoices.map((i) => <span key={i.id} className="mr-2 font-mono">{i.number} <StatusBadge status={i.status} /></span>)}</p> : null}
        </Panel>
      </div>

      <Tabs defaultValue="delivery">
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <TabsList><TabsTrigger value="delivery">Delivery order</TabsTrigger><TabsTrigger value="packing">Packing list</TabsTrigger></TabsList>
          <PrintButton />
        </div>
        {(["delivery", "packing"] as const).map((kind) => (
          <TabsContent key={kind} value={kind}>
            <div className="print-area">
              <article className="mx-auto max-w-3xl rounded-2xl border bg-white p-8 text-[13px] text-neutral-900">
                <header className="flex items-start justify-between border-b border-neutral-300 pb-4">
                  <div className="flex items-center gap-3"><LogoMark className="h-9 w-9 text-[#7a2e2e]" /><div><p className="font-display text-lg font-semibold">{APP.name}</p><p className="text-xs text-neutral-600">{SELLER.address}</p></div></div>
                  <div className="text-right"><p className="text-lg font-bold">{kind === "delivery" ? "DELIVERY ORDER" : "PACKING LIST"}</p><p className="font-mono">{o.number}</p><p className="text-xs text-neutral-600">{fmtDate(new Date().toISOString())}</p></div>
                </header>
                <div className="grid grid-cols-2 gap-6 py-4"><div><p className="text-xs uppercase text-neutral-500">Deliver to</p><p className="font-semibold">{o.companies?.name}</p><p>{o.delivery_address ?? o.companies?.country}</p></div><div className="text-right"><p className="text-xs uppercase text-neutral-500">Incoterm</p><p>{o.incoterm}</p></div></div>
                <table className="w-full border-collapse">
                  <thead><tr className="border-y border-neutral-300 text-left text-xs uppercase text-neutral-600"><th className="py-2">Product</th><th>Lot</th>{kind === "packing" ? <><th>Dimensions</th><th className="text-right">Pieces</th></> : <th>Pick from</th>}<th className="text-right">Volume</th></tr></thead>
                  <tbody>{docLines.map((r) => (
                    <tr key={r.key} className="border-b border-neutral-200"><td className="py-2">{r.species} {r.grade} · {r.form}</td><td className="font-mono">{r.lot}</td>{kind === "packing" ? <><td>{r.dims}</td><td className="text-right">{r.pieces || "—"}</td></> : <td>{"Direct customer delivery"}</td>}<td className="text-right tabular-nums">{m3(r.vol)}</td></tr>
                  ))}</tbody>
                  <tfoot><tr><td colSpan={kind === "packing" ? 4 : 3} className="pt-3 text-right font-semibold">Total</td><td className="pt-3 text-right font-bold">{m3(docLines.reduce((s, r) => s + r.vol, 0))}</td></tr></tfoot>
                </table>
                <div className="mt-10 grid grid-cols-2 gap-6 text-xs text-neutral-600"><p>Loaded by: ____________________</p><p className="text-right">Received in good order (name, signature, date): ____________________</p></div>
              </article>
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={poOpen} onOpenChange={setPoOpen}>
        <DialogContent className="rounded-3xl sm:max-w-2xl">
          <DialogHeader><DialogTitle>Create purchase orders for the shortfall</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">One draft PO is created per Chilean supplier, in USD.</p>
          <div className="space-y-3">{short.map((l) => (
            <div key={l.id} className="grid gap-2 rounded-2xl border p-3 sm:grid-cols-[minmax(0,1fr)_12rem_7rem]">
              <p className="text-sm"><strong>{l.species} {l.grade}</strong><br />{m3(Number(l.volume_m3) - Number(l.allocated_m3))} short</p>
              <Select value={po[l.id]?.supplier ?? ""} onValueChange={(v) => setPo({ ...po, [l.id]: { supplier: v, price: po[l.id]?.price ?? "" } })}><SelectTrigger aria-label={`Supplier for ${l.species}`}><SelectValue placeholder="Supplier" /></SelectTrigger><SelectContent>{suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
              <Input aria-label={`USD price per m³ for ${l.species}`} type="number" min={0} placeholder="$/m³" value={po[l.id]?.price ?? ""} onChange={(e) => setPo({ ...po, [l.id]: { supplier: po[l.id]?.supplier ?? "", price: e.target.value } })} />
            </div>
          ))}</div>
          <DialogFooter><Button variant="outline" onClick={() => setPoOpen(false)}>Cancel</Button><Button onClick={() => makePos.mutate()} disabled={makePos.isPending}>Create POs</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={invOpen} onOpenChange={setInvOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Invoice {o.companies?.name}</DialogTitle></DialogHeader>
          <Field label="Invoice currency" id="inv-cur"><Select value={invCur} onValueChange={setInvCur}><SelectTrigger id="inv-cur"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></Field>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt>Net</dt><dd>{money(inv.net, invCur, 2)}</dd></div>
            <div className="flex justify-between"><dt>VAT {inv.rate}% {inv.rate === 0 ? "(zero-rated export)" : "(German domestic sale)"}</dt><dd>{money(inv.vat, invCur, 2)}</dd></div>
            <div className="flex justify-between font-bold"><dt>Total</dt><dd>{money(inv.gross, invCur, 2)}</dd></div>
            <div className="flex justify-between text-muted-foreground"><dt>Due</dt><dd>{terms} days</dd></div>
          </dl>
          <DialogFooter><Button variant="outline" onClick={() => setInvOpen(false)}>Cancel</Button><Button onClick={() => invoice.mutate()} disabled={invoice.isPending}>Create invoice</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={alloc !== null} onOpenChange={(v) => !v && setAlloc(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Allocate a lot</DialogTitle></DialogHeader>
          {alloc ? <>
            <Field label="Lot" id="al-lot"><Select value={alloc.lot} onValueChange={(v) => setAlloc({ ...alloc, lot: v })}><SelectTrigger id="al-lot"><SelectValue placeholder={freeLots.length ? "Choose a lot" : "No free lots for this species"} /></SelectTrigger><SelectContent>{freeLots.map((l) => <SelectItem key={l.id} value={l.id}>{l.lot_code} · {l.products?.grade} · {m3(Number(l.volume_m3) - Number(l.allocated_m3))} free</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Volume (m³)" id="al-vol"><Input id="al-vol" type="number" min={0} step="0.001" value={alloc.vol} onChange={(e) => setAlloc({ ...alloc, vol: e.target.value })} /></Field>
          </> : null}
          <DialogFooter><Button variant="outline" onClick={() => setAlloc(null)}>Cancel</Button><Button disabled={!alloc?.lot || !(Number(alloc.vol) > 0) || allocate.isPending} onClick={() => alloc && allocate.mutate({ line: alloc.line, lot: alloc.lot, vol: Number(alloc.vol) })}>Allocate</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
