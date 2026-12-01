import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Copy, Plus, Ruler, Save, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/erp/field";
import { Bar, Panel, PrintButton, StatusBadge } from "@/components/erp/kit";
import { Proforma } from "@/components/erp/proforma";
import { avgCostQuery, companiesQuery, GRADES_FOR, productsQuery, SPECIES_LIST } from "@/lib/queries";
import { CURRENCIES, linesTotal, m3, marginEstimate, money, toGbp, volumeFromDims } from "@/lib/calc";
import { FORMS, INCOTERMS } from "@/config/trade";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";

const quoteQuery = (id: string) => queryOptions({
  queryKey: ["quote", id],
  queryFn: async () => {
    const [q, l, so] = await Promise.all([
      supabase.from("quotes").select("*, companies(name, country)").eq("id", id).maybeSingle(),
      supabase.from("quote_lines").select("*").eq("quote_id", id).order("position"),
      supabase.from("sales_orders").select("id, number").eq("quote_id", id).maybeSingle(),
    ]);
    if (q.error) throw q.error;
    if (!q.data) throw notFound();
    return { quote: q.data, lines: l.data ?? [], order: so.data };
  },
});

export const Route = createFileRoute("/_authenticated/m/quotes/$id")({
  head: () => pageHead("Quote builder", "Build, price and send a timber quote."),
  loader: ({ context, params }) => Promise.all([
    context.queryClient.ensureQueryData(quoteQuery(params.id)), context.queryClient.ensureQueryData(companiesQuery),
    context.queryClient.ensureQueryData(productsQuery), context.queryClient.ensureQueryData(avgCostQuery),
  ]),
  component: QuoteBuilder,
  errorComponent: () => <p className="text-destructive">This quote didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>That quote doesn't exist. <Link to="/m/quotes" className="underline">All quotes</Link></p>,
});

type L = { species: string; grade: string; form: string; volume_m3: string; unit_price: string; currency: string };

function QuoteBuilder() {
  const { id } = Route.useParams();
  const me = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { quote, lines: saved, order } = useSuspenseQuery(quoteQuery(id)).data;
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const { data: avgCost } = useSuspenseQuery(avgCostQuery);
  const editable = canWrite(me?.roles ?? [], "quotes") && quote.status !== "accepted";
  const [h, setH] = useState({ company_id: quote.company_id, currency: quote.currency, incoterm: quote.incoterm, valid_until: quote.valid_until ?? "", payment_terms_days: String(quote.payment_terms_days), notes: quote.notes ?? "" });
  const [lines, setLines] = useState<L[]>(saved.map((l) => ({ species: l.species, grade: l.grade, form: l.form, volume_m3: String(l.volume_m3), unit_price: String(l.unit_price), currency: l.currency })));
  const [helper, setHelper] = useState({ l: "4800", w: "100", t: "47", n: "100" });
  const species = SPECIES_LIST(products);
  const num = lines.map((l) => ({ species: l.species, volume_m3: Number(l.volume_m3) || 0, unit_price: Number(l.unit_price) || 0, currency: l.currency }));
  const total = linesTotal(num, h.currency);
  const margin = marginEstimate(num, avgCost);
  const vol = volumeFromDims(Number(helper.l), Number(helper.w), Number(helper.t), Number(helper.n));
  const company = companies.find((c) => c.id === h.company_id);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["quote", id] }); void qc.invalidateQueries({ queryKey: ["quotes"] }); };

  function validate() {
    if (!h.company_id) return "Choose a customer.";
    if (lines.length === 0) return "Add at least one line.";
    for (const [i, l] of lines.entries()) {
      if (!l.species) return `Line ${i + 1}: choose a species.`;
      if (!(Number(l.volume_m3) > 0)) return `Line ${i + 1}: volume must be more than 0.`;
      if (!(Number(l.unit_price) >= 0)) return `Line ${i + 1}: enter a price.`;
    }
    const t = Number(h.payment_terms_days); if (!Number.isInteger(t) || t < 0 || t > 365) return "Payment terms: 0–365 days.";
    return null;
  }
  async function persist(extra: Record<string, unknown> = {}) {
    const msg = validate(); if (msg) throw new Error(msg);
    const { error } = await supabase.from("quotes").update({
      company_id: h.company_id, currency: h.currency, incoterm: h.incoterm, valid_until: h.valid_until || null, payment_terms_days: Number(h.payment_terms_days), notes: h.notes.trim() || null, total: Math.round(total * 100) / 100, ...extra,
    }).eq("id", id);
    if (error) throw error;
    const del = await supabase.from("quote_lines").delete().eq("quote_id", id); if (del.error) throw del.error;
    const ins = await supabase.from("quote_lines").insert(lines.map((l, i) => ({ quote_id: id, position: i, species: l.species, grade: l.grade, form: l.form, volume_m3: Number(l.volume_m3), unit_price: Number(l.unit_price), currency: l.currency })));
    if (ins.error) throw ins.error;
  }
  const fail = (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't save the quote.");
  const save = useMutation({ mutationFn: () => persist(), onSuccess: () => { toast.success("Quote saved"); refresh(); }, onError: fail });
  const send = useMutation({
    mutationFn: async () => { await persist({ status: "sent", sent_at: new Date().toISOString() }); if (quote.deal_id) await supabase.from("deals").update({ stage: "quote" }).eq("id", quote.deal_id).neq("stage", "won"); },
    onSuccess: () => { toast.success("Marked as sent — copy the customer link to share it"); refresh(); void qc.invalidateQueries({ queryKey: ["deals"] }); }, onError: fail,
  });
  const accept = useMutation({
    mutationFn: async () => { if (editable) await persist(); const { data, error } = await supabase.rpc("convert_quote_to_order", { _quote_id: id }); if (error) throw error; return data; },
    onSuccess: (soId) => { toast.success("Accepted — sales order created"); refresh(); void qc.invalidateQueries({ queryKey: ["orders"] }); void qc.invalidateQueries({ queryKey: ["lots"] }); void navigate({ to: "/m/orders/$id", params: { id: soId } }); },
    onError: fail,
  });
  const link = typeof window !== "undefined" ? `${window.location.origin}/portal/${quote.share_token}` : "";
  const setLine = (i: number, patch: Partial<L>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const sel = (value: string, onChange: (v: string) => void, opts: readonly string[], label: string, placeholder = "Choose") => (
    <Select value={value} onValueChange={onChange} disabled={!editable}><SelectTrigger aria-label={label} className="min-w-28"><SelectValue placeholder={placeholder} /></SelectTrigger><SelectContent>{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>
  );

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/m/quotes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Quotes</Link>
        <div className="flex flex-wrap gap-2">
          {editable ? <Button variant="outline" className="rounded-full" onClick={() => save.mutate()} disabled={save.isPending}><Save />Save</Button> : null}
          {editable && quote.status === "draft" ? <Button variant="outline" className="rounded-full" onClick={() => send.mutate()} disabled={send.isPending}><Send />Mark sent</Button> : null}
          <Button variant="outline" className="rounded-full" onClick={() => { void navigator.clipboard.writeText(link).then(() => toast.success("Customer link copied")); }}><Copy />Copy customer link</Button>
          <PrintButton label="Pro-forma PDF" />
          {order ? <Button asChild className="rounded-full"><Link to="/m/orders/$id" params={{ id: order.id }}>Open {order.number}</Link></Button>
            : canWrite(me?.roles ?? [], "quotes") ? <Button className="rounded-full" onClick={() => accept.mutate()} disabled={accept.isPending}><CheckCircle2 />{accept.isPending ? "Creating order…" : "Accept & create order"}</Button> : null}
        </div>
      </div>
      <div className="no-print">
        <p className="text-sm font-semibold uppercase tracking-widest text-oak-deep">Quote builder</p>
        <h1 className="flex flex-wrap items-center gap-3 text-3xl font-semibold"><span className="font-mono">{quote.number}</span><StatusBadge status={quote.status} /></h1>
        {quote.signed_name ? <p className="text-sm text-muted-foreground">Signed online by {quote.signed_name} on {quote.signed_date}</p> : null}
      </div>

      <div className="no-print grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Customer and terms">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-3"><Field label="Customer" id="q-co"><Select value={h.company_id} onValueChange={(v) => setH({ ...h, company_id: v })} disabled={!editable}><SelectTrigger id="q-co"><SelectValue placeholder="Choose customer" /></SelectTrigger><SelectContent>{companies.filter((c) => c.kind !== "supplier" && c.kind !== "haulier").map((c) => <SelectItem key={c.id} value={c.id}>{c.name} · {c.country}</SelectItem>)}</SelectContent></Select></Field></div>
              <Field label="Quote currency" id="q-cur">{sel(h.currency, (v) => setH({ ...h, currency: v }), CURRENCIES, "Quote currency")}</Field>
              <Field label="Incoterm" id="q-inc">{sel(h.incoterm, (v) => setH({ ...h, incoterm: v }), INCOTERMS, "Incoterm")}</Field>
              <Field label="Valid until" id="q-valid"><Input id="q-valid" type="date" value={h.valid_until} disabled={!editable} onChange={(e) => setH({ ...h, valid_until: e.target.value })} /></Field>
              <Field label="Payment terms (days)" id="q-terms"><Input id="q-terms" type="number" min={0} max={365} value={h.payment_terms_days} disabled={!editable} onChange={(e) => setH({ ...h, payment_terms_days: e.target.value })} /></Field>
              <div className="sm:col-span-2"><Field label="Notes on the pro-forma" id="q-notes"><Textarea id="q-notes" rows={2} maxLength={1000} value={h.notes} disabled={!editable} onChange={(e) => setH({ ...h, notes: e.target.value })} /></Field></div>
            </div>
          </Panel>
          <Panel title="Lines" action={editable ? <Button size="sm" variant="outline" className="rounded-full" onClick={() => setLines([...lines, { species: "", grade: "", form: "Sawn", volume_m3: "", unit_price: "", currency: h.currency }])}><Plus />Add line</Button> : null}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="pb-2">Species</th><th>Grade</th><th>Form</th><th>Volume m³</th><th>Price / m³</th><th>Currency</th><th className="text-right">Amount</th><th /></tr></thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-t align-top">
                      <td className="py-2 pr-2">{sel(l.species, (v) => setLine(i, { species: v, grade: GRADES_FOR(products, v)[0] ?? "" }), species, `Line ${i + 1} species`)}</td>
                      <td className="pr-2">{sel(l.grade, (v) => setLine(i, { grade: v }), GRADES_FOR(products, l.species), `Line ${i + 1} grade`, "Any")}</td>
                      <td className="pr-2">{sel(l.form, (v) => setLine(i, { form: v }), FORMS, `Line ${i + 1} form`)}</td>
                      <td className="pr-2"><Input aria-label={`Line ${i + 1} volume`} type="number" min={0} step="0.001" value={l.volume_m3} disabled={!editable} onChange={(e) => setLine(i, { volume_m3: e.target.value })} className="w-24" /></td>
                      <td className="pr-2"><Input aria-label={`Line ${i + 1} unit price`} type="number" min={0} step="0.01" value={l.unit_price} disabled={!editable} onChange={(e) => setLine(i, { unit_price: e.target.value })} className="w-24" /></td>
                      <td className="pr-2">{sel(l.currency, (v) => setLine(i, { currency: v }), CURRENCIES, `Line ${i + 1} currency`)}</td>
                      <td className="pt-2 text-right tabular-nums">{money((Number(l.volume_m3) || 0) * (Number(l.unit_price) || 0), l.currency, 2)}</td>
                      <td className="pl-1">{editable ? <Button variant="ghost" size="icon" aria-label={`Remove line ${i + 1}`} onClick={() => setLines(lines.filter((_, j) => j !== i))}><Trash2 /></Button> : null}</td>
                    </tr>
                  ))}
                  {lines.length === 0 ? <tr><td colSpan={8} className="py-6 text-center text-muted-foreground">No lines yet — add one.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Totals and margin">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Total ({h.currency})</dt><dd className="text-xl font-bold tabular-nums">{money(total, h.currency, 2)}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>In GBP</dt><dd className="tabular-nums">{money(toGbp(total, h.currency))}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>Volume</dt><dd>{m3(num.reduce((s, l) => s + l.volume_m3, 0))}</dd></div>
              <div className="flex justify-between"><dt>Est. cost (avg lot cost)</dt><dd className="tabular-nums">{money(margin.cost)}</dd></div>
              <div className="flex justify-between"><dt>Est. margin</dt><dd className={`font-semibold tabular-nums ${margin.margin < 0 ? "text-destructive" : ""}`}>{money(margin.margin)} · {margin.pct.toFixed(1)}%</dd></div>
            </dl>
            <div className="mt-3"><Bar value={Math.max(0, margin.pct)} max={50} label={`Margin ${margin.pct.toFixed(1)}%`} /></div>
            <p className="mt-2 text-xs text-muted-foreground">Cost uses the average purchase cost per m³ of lots in stock for each species. {company?.country === "United Kingdom" ? "UK customer: 20% VAT is added on the invoice." : "Export: zero-rated on the invoice."}</p>
          </Panel>
          <Panel title="Volume helper">
            <div className="grid grid-cols-2 gap-3">
              {([["l", "Length (mm)"], ["w", "Width (mm)"], ["t", "Thickness (mm)"], ["n", "Pieces"]] as const).map(([k, label]) => (
                <Field key={k} label={label} id={`vh-${k}`}><Input id={`vh-${k}`} type="number" min={0} value={helper[k]} onChange={(e) => setHelper({ ...helper, [k]: e.target.value })} /></Field>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-2 text-sm"><Ruler className="h-4 w-4 text-oak" /><strong className="tabular-nums">{m3(vol.m3)}</strong><span className="text-muted-foreground">= {vol.cuft.toLocaleString("en-GB")} cubic feet</span></p>
            {editable && lines.length ? <div className="mt-3 flex flex-wrap gap-2">{lines.map((_, i) => <Button key={i} size="sm" variant="outline" className="rounded-full" onClick={() => setLine(i, { volume_m3: String(vol.m3) })}>Use for line {i + 1}</Button>)}</div> : null}
          </Panel>
        </div>
      </div>

      <section aria-label="Pro-forma preview" className="space-y-2">
        <h2 className="no-print font-sans text-base font-bold">Pro-forma preview</h2>
        <div className="print-area">
          <Proforma q={{ number: quote.number, created_at: quote.created_at, valid_until: h.valid_until || null, currency: h.currency, incoterm: h.incoterm, payment_terms_days: Number(h.payment_terms_days) || 0, notes: h.notes || null, customer: { name: company?.name ?? "—", country: company?.country ?? null }, lines: num.map((n, i) => ({ ...n, grade: lines[i]?.grade ?? "", form: lines[i]?.form ?? "" })), signed_name: quote.signed_name, signed_date: quote.signed_date }} />
        </div>
      </section>
    </div>
  );
}
