import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Trees } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/erp/page-header";
import { DataTable } from "@/components/erp/kit";
import { AddButton, RecordDialog, type FieldSpec } from "@/components/erp/crud";
import { productsQuery } from "@/lib/queries";
import { money } from "@/lib/calc";
import { FORMS } from "@/config/trade";
import { canWrite } from "@/config/modules";
import { useSession } from "@/hooks/use-session";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/m/products")({
  head: () => pageHead("Products", "Species, grades, sizes and list prices."),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  component: ProductsPage,
  errorComponent: () => <p className="text-destructive">Products didn't load. Please refresh.</p>,
  notFoundComponent: () => <p>Not found.</p>,
});

const FIELDS: FieldSpec[] = [
  { key: "sku", label: "SKU", required: true, max: 40 }, { key: "species", label: "Species", required: true, max: 80 }, { key: "grade", label: "Grade", required: true, max: 60 },
  { key: "form", label: "Form", type: "select", options: FORMS, required: true }, { key: "treatment", label: "Treatment", required: true, max: 80 }, { key: "dimensions", label: "Dimensions", required: true, max: 80 },
  { key: "origin", label: "Origin", required: true, max: 60 }, { key: "unit", label: "Unit", required: true, max: 20 }, { key: "list_price", label: "List price (EUR per unit)", type: "number", required: true },
  { key: "description", label: "Public description", type: "textarea", max: 1000, wide: true },
];

function ProductsPage() {
  const me = useSession();
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(productsQuery);
  const editable = canWrite(me?.roles ?? [], "products");
  const [edit, setEdit] = useState<Record<string, string> | null>(null);
  const save = useMutation({
    mutationFn: async (v: Record<string, string>) => {
      const g = (k: string) => (v[k] ?? "").trim();
      const row = { sku: g("sku").toUpperCase(), species: g("species"), grade: g("grade"), form: g("form") || "Sawn", treatment: g("treatment"), dimensions: g("dimensions"), origin: g("origin"), unit: g("unit"), list_price: Number(v["list_price"]) || 0, description: g("description") || null };
      const r = v["id"] ? await supabase.from("products").update(row).eq("id", v["id"]) : await supabase.from("products").insert(row);
      if (r.error) throw r.error;
    },
    onSuccess: () => { toast.success("Product saved"); setEdit(null); void qc.invalidateQueries({ queryKey: ["products"] }); },
    onError: (e: { code?: string }) => toast.error(e.code === "23505" ? "That SKU already exists." : "Couldn't save the product."),
  });
  return (
    <div className="space-y-6">
      <PageHeader icon={Trees} title="Products" subtitle="The public website shows these without prices." action={editable ? <AddButton label="New product" onClick={() => setEdit({ form: "Sawn", unit: "m³", treatment: "Untreated", origin: "Chile" })} /> : null} />
      <DataTable filename="products" rows={data} onRow={editable ? (p) => setEdit(Object.fromEntries(Object.entries(p).map(([k, x]) => [k, x == null ? "" : String(x)]))) : undefined} cols={[
        { key: "sku", label: "SKU", className: "font-mono" }, { key: "species", label: "Species" }, { key: "grade", label: "Grade" }, { key: "form", label: "Form" },
        { key: "dimensions", label: "Dimensions" }, { key: "origin", label: "Origin" }, { key: "list_price", label: "List price", render: (p) => `${money(Number(p.list_price))} / ${p.unit}` },
      ]} />
      <RecordDialog title={edit?.["id"] ? "Edit product" : "New product"} fields={FIELDS} value={edit} onClose={() => setEdit(null)} onSave={(v) => save.mutate(v)} saving={save.isPending} />
    </div>
  );
}
