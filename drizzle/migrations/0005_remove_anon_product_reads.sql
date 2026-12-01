DROP POLICY IF EXISTS "Public read products" ON public.products;
REVOKE SELECT ON public.products FROM anon;