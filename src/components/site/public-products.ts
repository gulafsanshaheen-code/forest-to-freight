import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Columns visitors may see. Prices are deliberately excluded (no prices on the public site).
const COLS = "id, sku, species, grade, treatment, dimensions, origin, unit, form, description";

export const publicProductsQuery = queryOptions({
  queryKey: ["public-products"],
  queryFn: async () => {
    const { data, error } = await supabase.from("products").select(COLS).order("species");
    if (error) throw error;
    return data;
  },
});
export const publicProductQuery = (id: string) => queryOptions({
  queryKey: ["public-product", id],
  queryFn: async () => {
    const { data, error } = await supabase.from("products").select(COLS).eq("id", id).maybeSingle();
    if (error) throw error;
    return data;
  },
});
