import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from "zod";
import { acceptSchema, quoteRequestSchema } from "./public-schemas";
import { getPublicProduct, listPublicProducts, saveQuoteRequest } from "./public.server";

// Public on purpose: website visitors are not signed in. Input is validated; it only creates a lead.
export const submitQuoteRequest = createServerFn({ method: "POST" })
  .inputValidator((d) => quoteRequestSchema.parse(d))
  .handler(async ({ data }) => saveQuoteRequest(data));

// Token alone no longer grants access to prices; verified ownership and AAL2 are required.
export const getPortalQuote = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ token: z.string().uuid() }).parse(d))
  .handler(async ({ data,context }) => {
    const {data:verified}=await context.supabase.rpc('verified_buyer');
    if(!verified)throw new Error('Verified buyer with two-factor authentication required');
    const {data:q,error}=await context.supabase.from('quotes').select('id, number, status, currency, incoterm, payment_terms_days, valid_until, notes, created_at, signed_name, signed_date, company_id').eq('share_token',data.token).maybeSingle();
    if(error)throw error;if(!q)return null;
    const {data:account}=await context.supabase.from('buyer_accounts').select('company_name').eq('user_id',context.userId).single();
    const {data:lines,error:le}=await context.supabase.from('quote_lines').select('species,grade,form,volume_m3,unit_price,currency').eq('quote_id',q.id).order('position').limit(100);if(le)throw le;
    return {...q,customer:{name:account?.company_name??'',country:'Germany'},lines:lines??[]};
  });

export const acceptQuoteOnline = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => acceptSchema.parse(d))
  .handler(async ({ data,context }) => {
    const {error}=await context.supabase.rpc('accept_buyer_quote',{_token:data.token,_name:data.name,_date:data.date});
    return error?{ok:false as const,error:error.message}:{ok:true as const};
  });

// Public on purpose: the catalogue is marketing content; only non-price columns are returned.
export const fetchPublicProducts = createServerFn({ method: "GET" }).handler(async () => listPublicProducts());

export const fetchPublicProduct = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => getPublicProduct(data.id));
