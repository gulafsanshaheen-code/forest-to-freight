import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Receipt } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/erp/page-header";
import { Field } from "@/components/erp/field";
import { DataTable, StatusBadge } from "@/components/erp/kit";
import { invoicesQuery, ordersQuery } from "@/lib/queries";
import { addDays, ageBucket, AGE_BUCKETS, fmtDate, money, toGbp } from "@/lib/calc";
import { recordPayment } from "@/lib/accounts";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";
import { InvoiceEditor, blankInvoice, type InvoiceEdit } from '@/components/erp/invoice-editor';

export const Route = createFileRoute("/_authenticated/m/invoices")({
  head: () => pageHead("Invoices & dunning", "EUR/USD invoices, proformas, credit notes, 40/60 schedules and receivables."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(invoicesQuery), context.queryClient.ensureQueryData(ordersQuery)]),
  component: InvoicesPage,
  errorComponent: () => <p className="text-destructive">Invoices didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

type Inv = ReturnType<typeof useInvoices>[number];
function useInvoices() { return useSuspenseQuery(invoicesQuery).data; }

function InvoicesPage() {
  const me = useSession();
  const qc = useQueryClient();
  const invoices = useInvoices();
  const { data: orders } = useSuspenseQuery(ordersQuery);
  const editable = canWrite(me?.roles ?? [], "invoices");
  const [pay, setPay] = useState<{ inv: Inv; amount: string; method: string; date: string } | null>(null);
  const [edit, setEdit] = useState<InvoiceEdit|null>(null);
  const uninvoiced = orders.filter((o) => !invoices.some((i) => i.sales_order_id === o.id));
  const open = invoices.filter((i) => i.balance > 0.005 && !['draft','void'].includes(i.status) && !['proforma','credit_note'].includes(i.document_type));

  const record = useMutation({
    mutationFn: async (p: NonNullable<typeof pay>) => {
      const amt = Number(p.amount);
      if (!(amt > 0)) throw new Error("Enter an amount above 0.");
      if (amt > p.inv.balance + 0.005) throw new Error("That's more than the balance due.");
      await recordPayment(p.inv, amt, p.method, p.date);
    },
    onSuccess: () => { toast.success("Payment recorded"); setPay(null); void qc.invalidateQueries({ queryKey: ["invoices"] }); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't record the payment."),
  });

  const debtors = Object.values(open.reduce<Record<string, { id: string; customer: string } & Record<string, number | string>>>((acc, i) => {
    const key = i.company_id;
    const row = (acc[key] ??= { id: key, customer: i.companies?.name ?? "—", ...Object.fromEntries(AGE_BUCKETS.map((b) => [b, 0])), total: 0 });
    const g = toGbp(i.balance, i.currency);
    row[ageBucket(i.due_date)] = Number(row[ageBucket(i.due_date)]) + g;
    row["total"] = Number(row["total"]) + g;
    return acc;
  }, {}));

  return (
    <div className="space-y-6">
      <PageHeader icon={Receipt} title="Invoices & dunning" subtitle={`${money(open.reduce((s, i) => s + toGbp(i.balance, i.currency), 0))} outstanding (EUR equivalent)`} action={editable?<Button onClick={()=>setEdit(blankInvoice())}>New invoice document</Button>:null}/>
      <p className="text-sm text-muted-foreground">New orders automatically create a 40% deposit invoice and 60% final draft. Final invoices are issued after accounts review.</p>
      {editable && uninvoiced.length ? <p className="rounded-2xl bg-accent/40 p-3 text-sm">{uninvoiced.length} sales order{uninvoiced.length === 1 ? "" : "s"} not invoiced yet: {uninvoiced.slice(0, 6).map((o) => <Link key={o.id} to="/m/orders/$id" params={{ id: o.id }} className="mr-2 font-mono underline">{o.number}</Link>)}</p> : null}
      <Tabs defaultValue="list">
        <TabsList><TabsTrigger value="list">All invoices</TabsTrigger><TabsTrigger value="aged">Aged debtors</TabsTrigger></TabsList>
        <TabsContent value="list">
          <DataTable filename="invoices" rows={invoices} onRow={i=>setEdit({...i,amount:Math.abs(Number(i.amount))})} cols={[
            { key: "number", label: "Number", className: "font-mono" },
            { key: "customer", label: "Customer", csv: (i) => i.companies?.name },
            { key: "issued_at", label: "Issued", render: (i) => fmtDate(i.issued_at) },
            { key: "due_date", label: "Due", render: (i) => fmtDate(i.due_date) },
            { key: "amount", label: "Net", csv: (i) => i.amount, render: (i) => money(Number(i.amount), i.currency, 2) },
            { key: "vat", label: "VAT", csv: (i) => i.vat, render: (i) => `${money(Number(i.vat), i.currency, 2)} (${i.vat_rate}%)` },
            { key: "balance", label: "Balance", csv: (i) => i.balance, render: (i) => <strong>{money(i.balance, i.currency, 2)}</strong> },
            { key: "currency", label: "Cur." },
            { key: 'document_type', label: 'Type' },
            { key: 'export_format', label: 'E-invoice' },
            { key: 'export_status', label: 'Readiness' },
            { key: 'reminder_count', label: 'Reminders' },
            { key: 'collection_status', label: 'Collection' },
            { key: "status", label: "Status", render: (i) => <StatusBadge status={i.status} /> },
            { key: "act", label: "", csv: () => "", render: (i) => editable && i.balance > 0.005 ? <Button size="sm" variant="outline" className="rounded-full" onClick={() => setPay({ inv: i, amount: i.balance.toFixed(2), method: "Bank transfer", date: addDays(0) })}>Record payment</Button> : null },
          ]} />
        </TabsContent>
        <TabsContent value="aged">
          <DataTable filename="aged-debtors" rows={debtors} cols={[
            { key: "customer", label: "Customer" },
            ...AGE_BUCKETS.map((b) => ({ key: b, label: b, csv: (r: (typeof debtors)[number]) => Math.round(Number(r[b]) * 100) / 100, render: (r: (typeof debtors)[number]) => Number(r[b]) ? money(Number(r[b])) : "—" })),
            { key: "total", label: "Total (EUR)", csv: (r) => Math.round(Number(r["total"]) * 100) / 100, render: (r) => <strong>{money(Number(r["total"]))}</strong> },
          ]} />
        </TabsContent>
      </Tabs>
      <InvoiceEditor value={edit} onClose={()=>setEdit(null)} editable={editable}/>
      <Dialog open={pay !== null} onOpenChange={(o) => !o && setPay(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Record payment · {pay?.inv.number}</DialogTitle></DialogHeader>
          {pay ? <div className="grid gap-4 sm:grid-cols-3">
            <Field label={`Amount (${pay.inv.currency})`} id="p-amt"><Input id="p-amt" type="number" min={0} step="0.01" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
            <Field label="Method" id="p-m"><Select value={pay.method} onValueChange={(v) => setPay({ ...pay, method: v })}><SelectTrigger id="p-m"><SelectValue /></SelectTrigger><SelectContent>{["Bank transfer", "SEPA", "SWIFT", "Letter of Credit"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Date" id="p-d"><Input id="p-d" type="date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></Field>
          </div> : null}
          <DialogFooter><Button variant="outline" onClick={() => setPay(null)}>Cancel</Button><Button onClick={() => pay && record.mutate(pay)} disabled={record.isPending}>Save payment</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
