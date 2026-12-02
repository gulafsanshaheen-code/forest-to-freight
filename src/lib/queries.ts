import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const companiesQuery = queryOptions({
  queryKey: ["companies"],
  queryFn: async () => {
    const { data, error } = await supabase.from("companies").select("id, name, kind, country").order("name");
    if (error) throw error;
    return data;
  },
});

export const contactsQuery = queryOptions({
  queryKey: ["contacts"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("contacts")
      .select("id, full_name, email, phone, position, company_id, companies(name, country)")
      .order("full_name");
    if (error) throw error;
    return data;
  },
});

export const dealsQuery = queryOptions({
  queryKey: ["deals"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("deals")
      .select("id, title, stage, value, probability, expected_close, position, company_id, owner_id, species, volume_m3, source, companies(name, country)")
      .order("position");
    if (error) throw error;
    return data;
  },
});

export const shipmentsQuery = queryOptions({
  queryKey: ["shipments"],
  queryFn: async () => {
    const { data, error } = await supabase.from("shipments").select("*").order("eta", { ascending: true });
    if (error) throw error;
    return data;
  },
});

export const gbp = (n: number) =>
  new Intl.NumberFormat("en-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export const profilesQuery = queryOptions({
  queryKey: ["profiles"],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("id, full_name").order("full_name");
    if (error) throw error;
    return data;
  },
});

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async () => {
    const { data, error } = await supabase.from("products").select("*").order("species");
    if (error) throw error;
    return data;
  },
});

export const lotsQuery = queryOptions({
  queryKey: ["lots"],
  queryFn: async () => {
    const { data, error } = await supabase.from("inventory_lots")
      .select("*, products(species, grade, dimensions, form, sku), shipments(reference, status, eta)")
      .order("received_at");
    if (error) throw error;
    return data;
  },
});

/** Average purchase cost per m³ (EUR) by species, from lots that passed QC. */
export const avgCostQuery = queryOptions({
  queryKey: ["avg-cost"],
  queryFn: async () => {
    const { data, error } = await supabase.from("inventory_lots").select("unit_cost, volume_m3, qc_status, products(species)");
    if (error) throw error;
    const acc: Record<string, { c: number; v: number }> = {};
    for (const l of data) {
      const sp = l.products?.species?.toLowerCase();
      if (!sp || l.qc_status === "fail") continue;
      const a = (acc[sp] ??= { c: 0, v: 0 });
      a.c += Number(l.unit_cost) * Number(l.volume_m3); a.v += Number(l.volume_m3);
    }
    return Object.fromEntries(Object.entries(acc).map(([k, a]) => [k, a.v ? a.c / a.v : 0]));
  },
});

export const quotesQuery = queryOptions({
  queryKey: ["quotes"],
  queryFn: async () => {
    const { data, error } = await supabase.from("quotes").select("id, number, status, total, currency, valid_until, created_at, company_id, deal_id, companies(name)").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const ordersQuery = queryOptions({
  queryKey: ["orders"],
  queryFn: async () => {
    const { data, error } = await supabase.from("sales_orders").select("id, number, status, total, currency, incoterm, created_at, company_id, quote_id, companies(name, country), sales_order_lines(needs_purchasing)").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const posQuery = queryOptions({
  queryKey: ["pos"],
  queryFn: async () => {
    const { data, error } = await supabase.from("purchase_orders").select("id, number, status, total, currency, created_at, expected_date, supplier_id, sales_order_id, shipment_id, companies(name), shipments!purchase_orders_shipment_id_fkey(reference)").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const invoicesQuery = queryOptions({
  queryKey: ["invoices"],
  queryFn: async () => {
    const { data, error } = await supabase.from("invoices").select("id, number, status, amount, vat, vat_rate, currency, issued_at, due_date, company_id, sales_order_id, shipment_id, reference_invoice_id, document_type, export_format, export_status, reminder_count, collection_status, companies(name, country), payments(amount)").order("issued_at", { ascending: false }).limit(500);
    if (error) throw error;
    return data.map((i) => {
      const paid = (i.payments ?? []).reduce((s, p) => s + Number(p.amount), 0);
      return { ...i, gross: Number(i.amount) + Number(i.vat), paid, balance: Number(i.amount) + Number(i.vat) - paid };
    });
  },
});

export const SPECIES_LIST = (products: { species: string }[]) => Array.from(new Set(products.map((p) => p.species))).sort();
export const GRADES_FOR = (products: { species: string; grade: string }[], species: string) => Array.from(new Set(products.filter((p) => p.species === species).map((p) => p.grade)));
