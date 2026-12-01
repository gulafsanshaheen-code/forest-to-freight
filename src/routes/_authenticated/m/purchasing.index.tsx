import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardList, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable, StatusBadge } from "@/components/erp/kit";
import { companiesQuery, posQuery } from "@/lib/queries";
import { docNumber, fmtDate, money } from "@/lib/calc";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/m/purchasing/")({
  head: () => pageHead("Purchase orders", "Buying from mills: draft, confirmed, shipped, received."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(posQuery), context.queryClient.ensureQueryData(companiesQuery)]),
  component: PosPage,
  errorComponent: () => <p className="text-destructive">Purchase orders didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function PosPage() {
  const me = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(posQuery);
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const create = useMutation({
    mutationFn: async () => {
      const sup = companies.find((c) => c.kind === "supplier" || c.kind === "both");
      if (!sup) throw new Error("Add a supplier company first.");
      const { data: p, error } = await supabase.from("purchase_orders").insert({ number: docNumber("PO"), supplier_id: sup.id, status: "draft", currency: "EUR", total: 0 }).select("id").single();
      if (error) throw error;
      return p.id;
    },
    onSuccess: (pid) => { void qc.invalidateQueries({ queryKey: ["pos"] }); void navigate({ to: "/m/purchasing/$id", params: { id: pid } }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="space-y-6">
      <PageHeader icon={ClipboardList} title="Purchase orders" subtitle="Create POs here or from a sales order shortfall."
        action={canWrite(me?.roles ?? [], "purchase_orders") ? <Button className="rounded-full" onClick={() => create.mutate()}><Plus />New PO</Button> : null} />
      <DataTable filename="purchase-orders" rows={data} onRow={(p) => void navigate({ to: "/m/purchasing/$id", params: { id: p.id } })} cols={[
        { key: "number", label: "Number", className: "font-mono" },
        { key: "supplier", label: "Supplier", csv: (p) => p.companies?.name },
        { key: "created_at", label: "Date", render: (p) => fmtDate(p.created_at) },
        { key: "shipment", label: "Shipment", csv: (p) => p.shipments?.reference ?? "" },
        { key: "total", label: "Total", csv: (p) => p.total, render: (p) => money(Number(p.total), p.currency) },
        { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
      ]} />
    </div>
  );
}
