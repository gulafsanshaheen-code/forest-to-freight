ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'verified_customer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'freight_forwarder';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'customs_broker';
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT exists(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role::text IN ('admin','sales','logistics','yard','accounts','management')) $$;