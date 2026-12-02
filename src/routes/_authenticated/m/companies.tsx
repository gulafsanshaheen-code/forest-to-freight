import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable, StatusBadge } from "@/components/erp/kit";
import { AddButton, RecordDialog, type FieldSpec } from "@/components/erp/crud";
import { money } from "@/lib/calc";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";
import {CorrespondenceLink} from "@/components/erp/correspondence-link";

const fullCompaniesQuery = queryOptions({
  queryKey: ["companies-full"],
  queryFn: async () => { const { data, error } = await supabase.from("companies").select("*").order("name"); if (error) throw error; return data; },
});

export const Route = createFileRoute("/_authenticated/m/companies")({
  head: () => pageHead("Companies", "Customers, suppliers and hauliers."),
  loader: ({ context }) => context.queryClient.ensureQueryData(fullCompaniesQuery),
  component: CompaniesPage,
  errorComponent: () => <p className="text-destructive">Companies didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

const KINDS = ["customer", "supplier", "both", "haulier"] as const;
const FIELDS: FieldSpec[] = [
  { key: "name", label: "Name", required: true, max: 140, wide: true }, { key: "kind", label: "Type", type: "select", options: KINDS, required: true },
  { key: "country", label: "Country", required: true, max: 60 }, { key: "city", label: "City", max: 80 }, { key: "vat_number", label: "VAT number", max: 30 },
  { key: "credit_limit", label: "Credit terms reference (EUR)", type: "number" }, { key: "payment_terms_days", label: "Payment terms (days)", type: "number" },
];

function CompaniesPage() {
  const me = useSession();
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(fullCompaniesQuery);
  const editable = canWrite(me?.roles ?? [], "companies");
  const [edit, setEdit] = useState<Record<string, string> | null>(null);
  const done = (msg: string) => { toast.success(msg); setEdit(null); void qc.invalidateQueries({ queryKey: ["companies-full"] }); void qc.invalidateQueries({ queryKey: ["companies"] }); };
  const save = useMutation({
    mutationFn: async (v: Record<string, string>) => {
      const row = { name: (v["name"] ?? "").trim(), kind: (v["kind"] ?? "customer") as (typeof KINDS)[number], country: (v["country"] ?? "").trim(), city: v["city"]?.trim() || null, vat_number: v["vat_number"]?.trim() || null, credit_limit: Number(v["credit_limit"]) || 0, payment_terms_days: Math.round(Number(v["payment_terms_days"]) || 30) };
      const r = v["id"] ? await supabase.from("companies").update(row).eq("id", v["id"]) : await supabase.from("companies").insert(row);
      if (r.error) throw r.error;
    },
    onSuccess: () => done("Company saved"), onError: () => toast.error("Couldn't save the company."),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("companies").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => done("Company deleted"), onError: () => toast.error("Can't delete — it has deals, orders or contacts."),
  });
  return (
    <div className="space-y-6">
      <PageHeader icon={Building2} title="Companies" subtitle={`${data.length} customers, suppliers and hauliers`} action={editable ? <AddButton label="New company" onClick={() => setEdit({ kind: "customer", country: "Germany", credit_limit: "0", payment_terms_days: "30" })} /> : null} />
      <DataTable filename="companies" rows={data} onRow={editable ? (c) => setEdit(Object.fromEntries(Object.entries(c).map(([k, x]) => [k, x == null ? "" : String(x)]))) : undefined} cols={[
        { key: "name", label: "Name" }, { key: "kind", label: "Type", render: (c) => <StatusBadge status="muted" label={c.kind} /> },
        { key: "country", label: "Country" }, { key: "city", label: "City" }, { key: "vat_number", label: "VAT" },
        { key:'trade_credit_limit',label:'Insured credit limit EUR',render:c=>money(Number(c.trade_credit_limit),'EUR',2) },
        { key:'credit_insurer',label:'Credit insurer' },
        { key: "credit_limit", label: "Credit terms reference", render: (c) => money(Number(c.credit_limit)) }, { key: "payment_terms_days", label: "Terms (days)" },
        {key:"messages",label:"",csv:()=>"",render:c=><div onClick={e=>e.stopPropagation()}><CorrespondenceLink {...(c.kind==="supplier"?{supplier:c.id}:{company:c.id})}/></div>},
      ]} />
      <RecordDialog title={edit?.["id"] ? "Edit company" : "New company"} fields={FIELDS} value={edit} onClose={() => setEdit(null)} onSave={(v) => save.mutate(v)} saving={save.isPending} onDelete={edit?.["id"] ? () => del.mutate(edit["id"] ?? "") : undefined} />
    </div>
  );
}
