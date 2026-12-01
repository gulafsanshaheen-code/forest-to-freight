import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FileStack, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/erp/page-header";
import { Field } from "@/components/erp/field";
import { DataTable, StatusBadge } from "@/components/erp/kit";
import { posQuery } from "@/lib/queries";
import { addDays, CURRENCIES, fmtDate, money } from "@/lib/calc";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";

const billsQuery = queryOptions({
  queryKey: ["bills"],
  queryFn: async () => {
    const { data, error } = await supabase.from("supplier_bills").select("*, companies(name), purchase_orders(number, total, currency)").order("issued_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/m/bills")({
  head: () => pageHead("Supplier bills", "Mill invoices matched to purchase orders."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(billsQuery), context.queryClient.ensureQueryData(posQuery)]),
  component: BillsPage,
  errorComponent: () => <p className="text-destructive">Bills didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function matchState(b: { amount: number; currency: string; purchase_orders: { total: number; currency: string } | null }) {
  if (!b.purchase_orders) return "unmatched";
  return b.purchase_orders.currency === b.currency && Math.abs(Number(b.purchase_orders.total) - Number(b.amount)) < 0.5 ? "matched" : "mismatch";
}

function BillsPage() {
  const me = useSession();
  const qc = useQueryClient();
  const { data: bills } = useSuspenseQuery(billsQuery);
  const { data: pos } = useSuspenseQuery(posQuery);
  const editable = canWrite(me?.roles ?? [], "supplier_bills");
  const [f, setF] = useState<{ number: string; po: string; amount: string; currency: string; due: string } | null>(null);
  const save = useMutation({
    mutationFn: async (x: NonNullable<typeof f>) => {
      const po = pos.find((p) => p.id === x.po); if (!po) throw new Error("Choose the purchase order.");
      if (!x.number.trim()) throw new Error("Enter the bill number.");
      if (!(Number(x.amount) > 0)) throw new Error("Enter the amount.");
      const { error } = await supabase.from("supplier_bills").insert({ number: x.number.trim().slice(0, 60), supplier_id: po.supplier_id, purchase_order_id: po.id, amount: Number(x.amount), currency: x.currency, due_date: x.due || null });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Bill added"); setF(null); void qc.invalidateQueries({ queryKey: ["bills"] }); }, onError: (e: Error) => toast.error(e.message),
  });
  const paid = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("supplier_bills").update({ status: "paid" }).eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Marked paid"); void qc.invalidateQueries({ queryKey: ["bills"] }); },
  });
  return (
    <div className="space-y-6">
      <PageHeader icon={FileStack} title="Supplier bills" subtitle="Each bill is checked against its purchase order total." action={editable ? <Button className="rounded-full" onClick={() => setF({ number: "", po: "", amount: "", currency: "EUR", due: addDays(30) })}><Plus />Add bill</Button> : null} />
      <DataTable filename="supplier-bills" rows={bills} cols={[
        { key: "number", label: "Bill", className: "font-mono" },
        { key: "supplier", label: "Supplier", csv: (b) => b.companies?.name },
        { key: "po", label: "PO", csv: (b) => b.purchase_orders?.number ?? "" },
        { key: "amount", label: "Bill amount", csv: (b) => b.amount, render: (b) => money(Number(b.amount), b.currency, 2) },
        { key: "po_total", label: "PO total", csv: (b) => b.purchase_orders?.total ?? "", render: (b) => b.purchase_orders ? money(Number(b.purchase_orders.total), b.purchase_orders.currency, 2) : "—" },
        { key: "match", label: "Match", csv: (b) => matchState(b), render: (b) => { const m = matchState(b); return <StatusBadge status={m === "unmatched" ? "missing" : m} label={m === "mismatch" && b.purchase_orders ? `Differs ${money(Number(b.amount) - Number(b.purchase_orders.total), b.currency, 2)}` : m} />; } },
        { key: "due_date", label: "Due", render: (b) => fmtDate(b.due_date) },
        { key: "status", label: "Status", render: (b) => <span className="flex items-center gap-2"><StatusBadge status={b.status} />{editable && b.status !== "paid" ? <Button size="sm" variant="ghost" onClick={() => paid.mutate(b.id)}>Mark paid</Button> : null}</span> },
      ]} />
      <Dialog open={f !== null} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Add supplier bill</DialogTitle></DialogHeader>
          {f ? <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Purchase order" id="b-po"><Select value={f.po} onValueChange={(v) => { const p = pos.find((x) => x.id === v); setF({ ...f, po: v, amount: p ? String(p.total) : f.amount, currency: p?.currency ?? f.currency }); }}><SelectTrigger id="b-po"><SelectValue placeholder="Choose PO" /></SelectTrigger><SelectContent>{pos.map((p) => <SelectItem key={p.id} value={p.id}>{p.number} · {p.companies?.name} · {money(Number(p.total), p.currency)}</SelectItem>)}</SelectContent></Select></Field></div>
            <Field label="Bill number" id="b-n"><Input id="b-n" maxLength={60} value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></Field>
            <Field label="Due" id="b-d"><Input id="b-d" type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
            <Field label="Amount" id="b-a"><Input id="b-a" type="number" min={0} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
            <Field label="Currency" id="b-c"><Select value={f.currency} onValueChange={(v) => setF({ ...f, currency: v })}><SelectTrigger id="b-c"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></Field>
          </div> : null}
          <DialogFooter><Button variant="outline" onClick={() => setF(null)}>Cancel</Button><Button onClick={() => f && save.mutate(f)} disabled={save.isPending}>Save bill</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
