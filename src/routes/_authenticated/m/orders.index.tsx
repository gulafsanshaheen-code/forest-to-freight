import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ShoppingCart } from "lucide-react";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable, StatusBadge } from "@/components/erp/kit";
import { ordersQuery } from "@/lib/queries";
import { fmtDate, money } from "@/lib/calc";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/m/orders/")({
  head: () => pageHead("Sales orders", "Confirmed orders, allocation and dispatch."),
  loader: ({ context }) => context.queryClient.ensureQueryData(ordersQuery),
  component: OrdersPage,
  errorComponent: () => <p className="text-destructive">Orders didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function OrdersPage() {
  const { data } = useSuspenseQuery(ordersQuery);
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader icon={ShoppingCart} title="Sales orders" subtitle="Accepting a quote creates the order and reserves stock." />
      <DataTable filename="sales-orders" rows={data} onRow={(o) => void navigate({ to: "/m/orders/$id", params: { id: o.id } })} cols={[
        { key: "number", label: "Number", className: "font-mono" },
        { key: "customer", label: "Customer", csv: (o) => o.companies?.name },
        { key: "created_at", label: "Date", render: (o) => fmtDate(o.created_at) },
        { key: "incoterm", label: "Incoterm" },
        { key: "total", label: "Total", csv: (o) => o.total, render: (o) => money(Number(o.total), o.currency) },
        { key: "stock", label: "Stock", csv: (o) => (o.sales_order_lines.some((l) => l.needs_purchasing) ? "Needs purchasing" : "Allocated"), render: (o) => o.sales_order_lines.some((l) => l.needs_purchasing) ? <StatusBadge status="missing" label="Needs purchasing" /> : <StatusBadge status="complete" label="Allocated" /> },
        { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
      ]} />
    </div>
  );
}
