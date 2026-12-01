import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { History } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable, StatusBadge } from "@/components/erp/kit";
import { profilesQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";

const auditQuery = queryOptions({
  queryKey: ["audit"],
  queryFn: async () => {
    const { data, error } = await supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/m/audit")({
  head: () => pageHead("Audit trail", "Who changed what, and when."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(auditQuery), context.queryClient.ensureQueryData(profilesQuery)]),
  component: AuditPage,
  errorComponent: () => <p className="text-destructive">The audit trail didn't load. Your role may not have access.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

const ALL = "__all";
const summary = (action: string, changes: unknown) => {
  if (!changes || typeof changes !== "object") return "";
  const c = changes as Record<string, unknown>;
  if (action === "update") return Object.entries(c).map(([k, v]) => { const x = v as { from: unknown; to: unknown }; return `${k}: ${JSON.stringify(x.from)} → ${JSON.stringify(x.to)}`; }).join("; ").slice(0, 300);
  const label = c["number"] ?? c["reference"] ?? c["lot_code"] ?? c["name"] ?? c["title"] ?? c["full_name"] ?? c["kind"] ?? "";
  return String(label);
};

function AuditPage() {
  const { data } = useSuspenseQuery(auditQuery);
  const { data: people } = useSuspenseQuery(profilesQuery);
  const [table, setTable] = useState(ALL);
  const name = (id: string | null) => (id ? people.find((p) => p.id === id)?.full_name ?? "Unknown user" : "System / customer portal");
  const tables = Array.from(new Set(data.map((d) => d.table_name))).sort();
  const rows = data.filter((d) => table === ALL || d.table_name === table);
  return (
    <div className="space-y-6">
      <PageHeader icon={History} title="Audit trail" subtitle="Latest 500 changes across sales, supply, compliance and accounts." />
      <DataTable filename="audit-trail" rows={rows}
        toolbar={<Select value={table} onValueChange={setTable}><SelectTrigger className="w-48 rounded-full" aria-label="Filter by area"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={ALL}>All areas</SelectItem>{tables.map((t) => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}</SelectContent></Select>}
        cols={[
          { key: "created_at", label: "When", csv: (r) => r.created_at, render: (r) => new Date(r.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) },
          { key: "who", label: "Who", csv: (r) => name(r.user_id) },
          { key: "table_name", label: "Area", render: (r) => r.table_name.replace(/_/g, " ") },
          { key: "action", label: "Action", render: (r) => <StatusBadge status={r.action === "delete" ? "fail" : r.action === "create" ? "pass" : "pending"} label={r.action} /> },
          { key: "changes", label: "What changed", csv: (r) => summary(r.action, r.changes), render: (r) => <span className="line-clamp-2 max-w-xl text-xs">{summary(r.action, r.changes)}</span> },
        ]} />
    </div>
  );
}
