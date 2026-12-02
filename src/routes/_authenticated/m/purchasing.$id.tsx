import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Check, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/erp/field";
import { Panel, StatusBadge } from "@/components/erp/kit";
import { companiesQuery, productsQuery, shipmentsQuery, SPECIES_LIST, GRADES_FOR } from "@/lib/queries";
import { CURRENCIES, m3, money } from "@/lib/calc";
import { FORMS, PO_FLOW } from "@/config/trade";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";
import {CorrespondenceLink} from "@/components/erp/correspondence-link";

const poQuery = (id: string) => queryOptions({
  queryKey: ["po", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("purchase_orders").select("*, purchase_order_lines(*), sales_orders(id, number), supplier_bills(id, number, amount, currency, status)").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) throw notFound();
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/m/purchasing/$id")({
  head: () => pageHead("Purchase order", "Lines, status and shipment link for a purchase order."),
  loader: ({ context, params }) => Promise.all([context.queryClient.ensureQueryData(poQuery(params.id)), context.queryClient.ensureQueryData(companiesQuery), context.queryClient.ensureQueryData(productsQuery), context.queryClient.ensureQueryData(shipmentsQuery)]),
  component: PoPage,
  errorComponent: () => <p className="text-destructive">This PO didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>That PO doesn't exist. <Link to="/m/purchasing" className="underline">All POs</Link></p>,
});

type L = { species: string; grade: string; form: string; volume_m3: string; unit_price: string; sales_order_line_id: string | null };
const NONE = "__none";

function PoPage() {
  const { id } = Route.useParams();
  const me = useSession();
  const qc = useQueryClient();
  const p = useSuspenseQuery(poQuery(id)).data;
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: shipments } = useSuspenseQuery(shipmentsQuery);
  const editable = canWrite(me?.roles ?? [], "purchase_orders");
  const [h, setH] = useState({ supplier_id: p.supplier_id, currency: p.currency, expected_date: p.expected_date ?? "", shipment_id: p.shipment_id ?? NONE });
  const [lines, setLines] = useState<L[]>(p.purchase_order_lines.map((l) => ({ species: l.species, grade: l.grade, form: l.form, volume_m3: String(l.volume_m3), unit_price: String(l.unit_price), sales_order_line_id: l.sales_order_line_id })));
  const total = lines.reduce((s, l) => s + (Number(l.volume_m3) || 0) * (Number(l.unit_price) || 0), 0);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["po", id] }); void qc.invalidateQueries({ queryKey: ["pos"] }); };
  const save = useMutation({
    mutationFn: async (status?: string) => {
      if (lines.some((l) => !l.species || !(Number(l.volume_m3) > 0))) throw new Error("Each line needs a species and a volume.");
      const { error } = await supabase.from("purchase_orders").update({ supplier_id: h.supplier_id, currency: h.currency, expected_date: h.expected_date || null, shipment_id: h.shipment_id === NONE ? null : h.shipment_id, total, ...(status ? { status } : {}) }).eq("id", id);
      if (error) throw error;
      const d = await supabase.from("purchase_order_lines").delete().eq("purchase_order_id", id); if (d.error) throw d.error;
      if (lines.length) { const i = await supabase.from("purchase_order_lines").insert(lines.map((l) => ({ purchase_order_id: id, species: l.species, grade: l.grade, form: l.form, volume_m3: Number(l.volume_m3), unit_price: Number(l.unit_price) || 0, sales_order_line_id: l.sales_order_line_id }))); if (i.error) throw i.error; }
    },
    onSuccess: (_d, s) => { toast.success(s ? `Marked ${s}` : "PO saved"); refresh(); },
    onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't save the PO."),
  });
  const setLine = (i: number, patch: Partial<L>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const idx = PO_FLOW.indexOf(p.status as (typeof PO_FLOW)[number]);
  const next = PO_FLOW[idx + 1];
  const bill = p.supplier_bills[0];

  return (
    <div className="space-y-6">
      <Link to="/m/purchasing" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Purchase orders</Link>
      <CorrespondenceLink supplier={p.supplier_id} {...(p.shipment_id?{container:p.shipment_id}:{})} {...(p.sales_order_id?{order:p.sales_order_id}:{})}/>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-3 text-3xl font-semibold"><span className="font-mono">{p.number}</span><StatusBadge status={p.status} /></h1>
          <p className="text-muted-foreground">{money(total, h.currency)} · {m3(lines.reduce((s, l) => s + (Number(l.volume_m3) || 0), 0))}{p.sales_orders ? <> · for <Link className="underline" to="/m/orders/$id" params={{ id: p.sales_orders.id }}>{p.sales_orders.number}</Link></> : null}</p>
        </div>
        {editable ? <div className="flex flex-wrap gap-2"><Button variant="outline" className="rounded-full" onClick={() => save.mutate(undefined)}><Save />Save</Button>{next ? <Button className="rounded-full" onClick={() => save.mutate(next)}><Check />Mark {next}</Button> : null}</div> : null}
      </div>
      <ol className="flex flex-wrap gap-2" aria-label="PO progress">{PO_FLOW.map((s, i) => <li key={s} className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${i <= idx ? "bg-oak text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}. {s}</li>)}</ol>
      <Panel title="Supplier and delivery">
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Supplier" id="po-sup"><Select value={h.supplier_id} onValueChange={(v) => setH({ ...h, supplier_id: v })} disabled={!editable}><SelectTrigger id="po-sup"><SelectValue /></SelectTrigger><SelectContent>{companies.filter((c) => c.kind === "supplier" || c.kind === "both").map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Currency" id="po-cur"><Select value={h.currency} onValueChange={(v) => setH({ ...h, currency: v })} disabled={!editable}><SelectTrigger id="po-cur"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Expected" id="po-exp"><Input id="po-exp" type="date" value={h.expected_date} disabled={!editable} onChange={(e) => setH({ ...h, expected_date: e.target.value })} /></Field>
          <Field label="Shipment" id="po-sh"><Select value={h.shipment_id} onValueChange={(v) => setH({ ...h, shipment_id: v })} disabled={!editable}><SelectTrigger id="po-sh"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={NONE}>Not booked</SelectItem>{shipments.filter((s) => s.direction === "import").map((s) => <SelectItem key={s.id} value={s.id}>{s.reference} · {s.origin_port} → {s.destination_port}</SelectItem>)}</SelectContent></Select></Field>
        </div>
      </Panel>
      <Panel title="Lines" action={editable ? <Button size="sm" variant="outline" className="rounded-full" onClick={() => setLines([...lines, { species: "", grade: "", form: "Sawn", volume_m3: "", unit_price: "", sales_order_line_id: null }])}><Plus />Add line</Button> : null}>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="pb-2">Species</th><th>Grade</th><th>Form</th><th>m³</th><th>Price / m³</th><th className="text-right">Amount</th><th /></tr></thead>
          <tbody>{lines.map((l, i) => (
            <tr key={i} className="border-t">
              <td className="py-2 pr-2"><Select value={l.species} onValueChange={(v) => setLine(i, { species: v, grade: GRADES_FOR(products, v)[0] ?? "" })} disabled={!editable}><SelectTrigger aria-label={`Line ${i + 1} species`}><SelectValue placeholder="Species" /></SelectTrigger><SelectContent>{SPECIES_LIST(products).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></td>
              <td className="pr-2"><Select value={l.grade} onValueChange={(v) => setLine(i, { grade: v })} disabled={!editable}><SelectTrigger aria-label={`Line ${i + 1} grade`}><SelectValue placeholder="Any" /></SelectTrigger><SelectContent>{GRADES_FOR(products, l.species).map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent></Select></td>
              <td className="pr-2"><Select value={l.form} onValueChange={(v) => setLine(i, { form: v })} disabled={!editable}><SelectTrigger aria-label={`Line ${i + 1} form`}><SelectValue /></SelectTrigger><SelectContent>{FORMS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select></td>
              <td className="pr-2"><Input aria-label={`Line ${i + 1} volume`} type="number" min={0} className="w-24" value={l.volume_m3} disabled={!editable} onChange={(e) => setLine(i, { volume_m3: e.target.value })} /></td>
              <td className="pr-2"><Input aria-label={`Line ${i + 1} price`} type="number" min={0} className="w-24" value={l.unit_price} disabled={!editable} onChange={(e) => setLine(i, { unit_price: e.target.value })} /></td>
              <td className="text-right tabular-nums">{money((Number(l.volume_m3) || 0) * (Number(l.unit_price) || 0), h.currency, 2)}</td>
              <td>{editable ? <Button size="icon" variant="ghost" aria-label={`Remove line ${i + 1}`} onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 /></Button> : null}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </Panel>
      <Panel title="Supplier bill match">
        {bill ? (
          <p className="text-sm">Bill <span className="font-mono">{bill.number}</span>: {money(Number(bill.amount), bill.currency, 2)} vs PO {money(total, h.currency, 2)} — {Math.abs(Number(bill.amount) - total) < 0.5 ? <StatusBadge status="matched" /> : <StatusBadge status="mismatch" label={`Differs by ${money(Number(bill.amount) - total, h.currency, 2)}`} />}</p>
        ) : <p className="text-sm text-muted-foreground">No supplier bill recorded yet. Accounts can add one under Supplier bills.</p>}
      </Panel>
    </div>
  );
}
