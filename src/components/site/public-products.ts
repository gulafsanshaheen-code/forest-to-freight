import { queryOptions } from "@tanstack/react-query";
import { fetchPublicProduct, fetchPublicProducts } from "@/lib/public.functions";

export const publicProductsQuery = queryOptions({
  queryKey: ["public-products"],
  queryFn: () => fetchPublicProducts(),
});
export const publicProductQuery = (id: string) => queryOptions({
  queryKey: ["public-product", id],
  queryFn: () => fetchPublicProduct({ data: { id } }),
});
