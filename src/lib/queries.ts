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
      .select("id, title, stage, value, probability, expected_close, position, company_id, companies(name)")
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
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);
