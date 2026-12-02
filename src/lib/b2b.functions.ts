import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
export const buyerAccount=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data,error}=await context.supabase.from('buyer_accounts').select('*').eq('user_id',context.userId).maybeSingle();if(error)throw error;return data;
});
export const createBuyerAccount=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({company_name:z.string().trim().min(2).max(160),vat_id:z.string().trim().regex(/^[A-Z]{2}[A-Z0-9]{8,12}$/),contact_name:z.string().trim().min(2).max(100),delivery_address:z.string().trim().min(10).max(500)}).parse(d)).handler(async({data,context})=>{
 const r=await context.supabase.from('buyer_accounts').insert({...data,user_id:context.userId,verification_status:'pending'}).select('id').single();if(r.error)throw new Error(r.error.message);return r.data;
});
export const buyerCatalogue=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:verified}=await context.supabase.rpc('verified_buyer');if(!verified)throw new Error('Verified VAT ID and two-factor authentication required');
 const [p,a,r]=await Promise.all([context.supabase.from('products').select('id,species,grade,form,dimensions,list_price').order('species').limit(100),context.supabase.rpc('buyer_availability'),context.supabase.from('container_requests').select('id,reference,status,amount,currency,volume_m3,incoterm,delivery_address,lines,signed_name,created_at').eq('user_id',context.userId).order('created_at',{ascending:false}).limit(100)]);if(p.error||a.error||r.error)throw new Error('Buyer catalogue unavailable');return {products:p.data,availability:a.data,requests:r.data};
});
export const submitBindingRequest=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({incoterm:z.enum(['CIF Hamburg','DDP customer address']),delivery_address:z.string().max(500),signed_name:z.string().trim().min(2).max(100),agree:z.literal(true),lines:z.array(z.object({product_id:z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/),length_mm:z.number().positive().max(12000),width_mm:z.number().positive().max(2500),thickness_mm:z.number().positive().max(1000),packs:z.number().int().positive().max(1000),pieces_per_pack:z.number().int().positive().max(10000)})).min(1).max(30)}).parse(d)).handler(async({data,context})=>{
 const {data:verified}=await context.supabase.rpc('verified_buyer');if(!verified)throw new Error('Verified VAT ID and two-factor authentication required');
 const {data:account,error}=await context.supabase.from('buyer_accounts').select('company_id').eq('user_id',context.userId).single();if(error||!account.company_id)throw new Error('A verified customer account is required');
 const {data:request,error:e}=await context.supabase.from('container_requests').insert({reference:`CR-${crypto.randomUUID().slice(0,8).toUpperCase()}`,user_id:context.userId,company_id:account.company_id,incoterm:data.incoterm,delivery_address:data.delivery_address,signed_name:data.signed_name,lines:data.lines,amount:0,volume_m3:1,currency:'EUR'}).select('id,reference,amount,volume_m3').single();if(e)throw new Error(e.message);return request;
});
