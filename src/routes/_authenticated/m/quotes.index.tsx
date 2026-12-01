import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable, StatusBadge } from "@/components/erp/kit";
import { quotesQuery } from "@/lib/queries";
import { fmtDate, money } from "@/lib/calc";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/m/quotes/")({
  head: () => pageHead("Quotes", "Quotes from draft to accepted."),
  loader: ({ context }) => context.queryClient.ensureQueryData(quotesQuery),
  component: QuotesPage,
  errorComponent: () => <p className="text-destructive">Quotes didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function QuotesPage() {
  const { data } = useSuspenseQuery(quotesQuery);
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader icon={FileText} title="Quotes" subtitle="Create quotes from a lead in the pipeline. Open one to edit, send or accept it." />
      <DataTable filename="quotes" rows={data} onRow={(q) => void navigate({ to: "/m/quotes/$id", params: { id: q.id } })} cols={[
        { key: "number", label: "Number", className: "font-mono" },
        { key: "customer", label: "Customer", csv: (q) => q.companies?.name },
        { key: "total", label: "Total", csv: (q) => q.total, render: (q) => money(Number(q.total), q.currency) },
        { key: "currency", label: "Currency" },
        { key: "valid_until", label: "Valid until", render: (q) => fmtDate(q.valid_until) },
        { key: "status", label: "Status", render: (q) => <StatusBadge status={q.status} /> },
      ]} />
    </div>
  );
}
