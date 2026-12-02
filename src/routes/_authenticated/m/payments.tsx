import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Banknote, Check, FileDown, FileUp } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable, downloadCsv, StatusBadge } from "@/components/erp/kit";
import { invoicesQuery } from "@/lib/queries";
import { fmtDate, matchBankLine, money, parseCsv } from "@/lib/calc";
import { recordPayment } from "@/lib/accounts";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";

const bankQuery = queryOptions({
  queryKey: ["bank"],
  queryFn: async () => {
    const [b, p] = await Promise.all([
      supabase.from("bank_lines").select("*, invoices(number)").order("booked_at", { ascending: false }),
      supabase.from("payments").select("*, invoices(number, currency, companies(name))").order("paid_at", { ascending: false }),
    ]);
    if (b.error) throw b.error;
    return { lines: b.data, payments: p.data ?? [] };
  },
});

export const Route = createFileRoute("/_authenticated/m/payments")({
  head: () => pageHead("Bank & payments", "Import bank lines and match them to invoices."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(bankQuery), context.queryClient.ensureQueryData(invoicesQuery)]),
  component: BankPage,
  errorComponent: () => <p className="text-destructive">Banking didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function BankPage() {
  const me = useSession();
  const qc = useQueryClient();
  const { lines, payments } = useSuspenseQuery(bankQuery).data;
  const { data: invoices } = useSuspenseQuery(invoicesQuery);
  const editable = canWrite(me?.roles ?? [], "bank_lines");
  const openInv = invoices.filter((i) => i.balance > 0.005).map((i) => ({ id: i.id, number: i.number, balance: Math.round(i.balance * 100) / 100 }));
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["bank"] }); void qc.invalidateQueries({ queryKey: ["invoices"] }); };

  const importCsv = useMutation({
    mutationFn: async (file: File) => {
      if (file.size > 1_000_000) throw new Error("Keep the CSV under 1 MB.");
      const rows = parseCsv(await file.text());
      const head = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
      const ix = (n: string) => head.indexOf(n);
      if (ix("date") < 0 || ix("amount") < 0 || ix("description") < 0) throw new Error("CSV needs date, description, reference and amount columns.");
      const out = rows.slice(1).map((r) => ({ booked_at: (r[ix("date")] ?? "").trim(), description: (r[ix("description")] ?? "").trim().slice(0, 200), reference: ix("reference") >= 0 ? (r[ix("reference")] ?? "").trim().slice(0, 80) || null : null, amount: Number((r[ix("amount")] ?? "").replace(/[£€$,\s]/g, "")) }))
        .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.booked_at) && Number.isFinite(r.amount) && r.description);
      if (!out.length) throw new Error("No valid lines found (dates as YYYY-MM-DD).");
      const { error } = await supabase.from("bank_lines").insert(out.slice(0, 500));
      if (error) throw error;
      return out.length;
    },
    onSuccess: (n) => { toast.success(`Imported ${n} bank lines`); refresh(); }, onError: (e: Error) => toast.error(e.message.length < 120 ? e.message : "Import failed."),
  });
  const confirm = useMutation({
    mutationFn: async (a: { lineId: string; invoiceId: string; amount: number; date: string }) => {
      const inv = invoices.find((i) => i.id === a.invoiceId); if (!inv) throw new Error("Invoice not found.");
      const pid = await recordPayment(inv, Math.min(a.amount, inv.balance), "Bank transfer", a.date);
      const { error } = await supabase.from("bank_lines").update({ matched_invoice_id: a.invoiceId, payment_id: pid }).eq("id", a.lineId);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Matched and payment recorded"); refresh(); }, onError: (e: Error) => toast.error(e.message.length < 90 ? e.message : "Couldn't match."),
  });
  const sample = () => {
    const inv = openInv.slice(0, 3);
    downloadCsv("dummy-bank-lines", [
      ...inv.map((i, n) => ({ date: new Date(Date.now() - n * 86400000).toISOString().slice(0, 10), description: `SEPA CUSTOMER TRANSFER`, reference: i.number, amount: i.balance })),
      { date: new Date().toISOString().slice(0, 10), description: "BANK CHARGES", reference: "", amount: -12.5 },
    ], ["date", "description", "reference", "amount"]);
  };

  const unmatched = lines.filter((l) => !l.matched_invoice_id);
  return (
    <div className="space-y-6">
      <PageHeader icon={Banknote} title="Bank & payments" subtitle={`${unmatched.length} bank lines to reconcile`} action={editable ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-full" onClick={sample}><FileDown />Dummy CSV</Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-within:ring-3 focus-within:ring-ring"><FileUp className="h-4 w-4" />Import CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) importCsv.mutate(f); e.target.value = ""; }} /></label>
        </div>) : null} />
      <Tabs defaultValue="rec">
        <TabsList><TabsTrigger value="rec">Reconciliation</TabsTrigger><TabsTrigger value="payments">Payments ({payments.length})</TabsTrigger></TabsList>
        <TabsContent value="rec">
          <DataTable filename="bank-lines" rows={lines} cols={[
            { key: "booked_at", label: "Date", render: (l) => fmtDate(l.booked_at) },
            { key: "description", label: "Description" }, { key: "reference", label: "Reference" },
            { key: "amount", label: "Amount", csv: (l) => l.amount, render: (l) => <span className={Number(l.amount) < 0 ? "text-destructive" : ""}>{money(Number(l.amount), "EUR", 2)}</span> },
            { key: "match", label: "Match", csv: (l) => l.invoices?.number ?? matchBankLine({ amount: Number(l.amount), reference: l.reference, description: l.description }, openInv)?.invoice.number ?? "", render: (l) => {
              if (l.invoices) return <StatusBadge status="matched" label={`Matched ${l.invoices.number}`} />;
              const m = Number(l.amount) > 0 ? matchBankLine({ amount: Number(l.amount), reference: l.reference, description: l.description }, openInv) : null;
              if (!m) return <span className="text-xs text-muted-foreground">No suggestion</span>;
              return <span className="flex items-center gap-2"><span className="text-xs">{m.invoice.number} <span className="text-muted-foreground">(by {m.how})</span></span>{editable ? <Button size="sm" className="rounded-full" onClick={() => confirm.mutate({ lineId: l.id, invoiceId: m.invoice.id, amount: Number(l.amount), date: l.booked_at })}><Check />Confirm</Button> : null}</span>;
            } },
          ]} />
        </TabsContent>
        <TabsContent value="payments">
          <DataTable filename="payments" rows={payments} cols={[
            { key: "paid_at", label: "Date", render: (p) => fmtDate(p.paid_at) },
            { key: "invoice", label: "Invoice", csv: (p) => p.invoices?.number },
            { key: "customer", label: "Customer", csv: (p) => p.invoices?.companies?.name },
            { key: "method", label: "Method" },
            { key: "amount", label: "Amount", csv: (p) => p.amount, render: (p) => money(Number(p.amount), p.invoices?.currency ?? "EUR", 2) },
          ]} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
