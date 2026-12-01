import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable } from "@/components/erp/kit";
import { pageHead } from "@/lib/head";

const REPORTS = {
  deals: { label: "Pipeline (leads and deals)", sel: "title, stage, source, species, volume_m3, value, probability, expected_close, created_at, companies(name, country)" },
  quotes: { label: "Quotes", sel: "number, status, currency, total, incoterm, valid_until, signed_name, created_at, companies(name)" },
  sales_orders: { label: "Sales orders", sel: "number, status, currency, total, incoterm, created_at, companies(name)" },
  sales_order_lines: { label: "Sales order lines and allocation", sel: "species, grade, form, volume_m3, allocated_m3, needs_purchasing, unit_price, currency, sales_orders(number)" },
  purchase_orders: { label: "Purchase orders", sel: "number, status, currency, total, expected_date, created_at, companies(name)" },
  shipments: { label: "Shipments", sel: "reference, direction, vessel, container_no, bill_of_lading, seal_no, origin_port, destination_port, etd, eta, status, progress, ready_to_ship" },
  shipment_costs: { label: "Landed costs", sel: "kind, amount, currency, fx_to_gbp, description, created_at, shipments(reference)" },
  inventory_lots: { label: "Stock lots", sel: "lot_code, yard, yard_location, volume_m3, allocated_m3, pieces, moisture_pct, qc_status, status, unit_cost, received_at, products(species, grade)" },
  invoices: { label: "Invoices", sel: "number, status, currency, amount, vat, vat_rate, issued_at, due_date, companies(name)" },
  payments: { label: "Payments", sel: "amount, method, paid_at, invoices(number)" },
  bank_lines: { label: "Bank lines", sel: "booked_at, description, reference, amount, invoices(number)" },
  supplier_bills: { label: "Supplier bills", sel: "number, amount, currency, status, issued_at, due_date, companies(name), purchase_orders(number)" },
  certificates: { label: "Certificates", sel: "name, kind, reference, issued_at, expires_at, companies(name)" },
  compliance_items: { label: "Compliance checklist items", sel: "item, required, status, updated_at, shipments(reference)" },
  companies: { label: "Companies", sel: "name, kind, country, city, vat_number, credit_limit, payment_terms_days" },
  contacts: { label: "Contacts", sel: "full_name, email, phone, position, companies(name)" },
  products: { label: "Products", sel: "sku, species, grade, form, treatment, dimensions, origin, unit, list_price" },
  quote_requests: { label: "Website quote requests", sel: "name, company, email, phone, country, species, form, grade, volume, volume_unit, destination_port, incoterm, created_at" },
} as const;
type Key = keyof typeof REPORTS;

/** Flattens nested relations into "relation.field" columns. */
function flatten(row: Record<string, unknown>, prefix = ""): Record<string, unknown> {
  return Object.entries(row).reduce<Record<string, unknown>>((acc, [k, v]) => {
    if (v && typeof v === "object" && !Array.isArray(v)) Object.assign(acc, flatten(v as Record<string, unknown>, `${prefix}${k}.`));
    else acc[`${prefix}${k}`] = v;
    return acc;
  }, {});
}

const reportQuery = (key: Key) => queryOptions({
  queryKey: ["report", key],
  queryFn: async () => {
    // Dynamic table name: the typed client can't model this union, so use a narrow untyped view of it.
    const db = supabase as unknown as { from: (t: string) => { select: (s: string) => { limit: (n: number) => PromiseLike<{ data: unknown[] | null; error: Error | null }> } } };
    const { data, error } = await db.from(key).select(REPORTS[key].sel).limit(2000);
    if (error) throw error;
    return (data as unknown as Record<string, unknown>[]).map((r, i) => ({ id: String(i), ...flatten(r) }));
  },
});

export const Route = createFileRoute("/_authenticated/m/reports")({
  head: () => pageHead("Reports", "Every list, exportable to CSV."),
  component: ReportsPage,
  errorComponent: () => <p className="text-destructive">This report didn't load. Your role may not have access to it.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

function ReportsPage() {
  const [key, setKey] = useState<Key>("deals");
  return (
    <div className="space-y-6">
      <PageHeader icon={BarChart3} title="Reports" subtitle="Pick a list, search it, and export it to CSV." />
      <Select value={key} onValueChange={(v) => setKey(v as Key)}>
        <SelectTrigger className="w-80 rounded-full" aria-label="Choose report"><SelectValue /></SelectTrigger>
        <SelectContent>{(Object.keys(REPORTS) as Key[]).map((k) => <SelectItem key={k} value={k}>{REPORTS[k].label}</SelectItem>)}</SelectContent>
      </Select>
      <Report key={key} k={key} />
    </div>
  );
}

function Report({ k }: { k: Key }) {
  const { data } = useSuspenseQuery(reportQuery(k));
  const cols = Object.keys(data[0] ?? {}).filter((c) => c !== "id").map((c) => ({ key: c, label: c.replace(/_/g, " "), render: (r: Record<string, unknown>) => { const v = r[c]; return v == null ? "—" : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v); } }));
  return <DataTable filename={`report-${k}`} rows={data} cols={cols} empty="No rows, or your role can't see this list." />;
}
