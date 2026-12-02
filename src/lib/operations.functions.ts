import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { operation } from '@/config/operations';
import { validateOperation } from './operations-validation';
import { toCsv } from './calc';
const keySchema=z.object({key:z.string().max(40)});
export const loadOperations=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>keySchema.parse(d)).handler(async({data,context})=>{
 const def=operation(data.key);if(!def)throw new Error('Unknown operational area');
 const {data:staff,error:roleError}=await context.supabase.rpc('is_staff',{_user_id:context.userId});if(roleError||!staff)throw new Error('Staff access required');
 const [rows,companies,shipments,orders]=await Promise.all([context.supabase.from(def.table).select('*').order('created_at',{ascending:false}).limit(200),context.supabase.from('companies').select('id,name,kind,trade_credit_limit').order('name').limit(300),context.supabase.from('shipments').select('id,reference,container_no').order('created_at',{ascending:false}).limit(200),context.supabase.from('sales_orders').select('id,number').order('created_at',{ascending:false}).limit(200)]);
 if(rows.error)throw rows.error;return {rows:rows.data,companies:companies.data??[],shipments:shipments.data??[],orders:orders.data??[]};
});
const recordSchema=z.object({key:z.string(),id:z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/).optional(),reference:z.string().trim().min(2).max(120),status:z.string(),company_id:z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/).nullable(),supplier_id:z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/).nullable(),shipment_id:z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/).nullable(),sales_order_id:z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/).nullable(),amount:z.number().finite().nonnegative(),currency:z.enum(['EUR','USD']),details:z.record(z.string(),z.unknown())});
export const saveOperation=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>recordSchema.parse(d)).handler(async({data,context})=>{
 const def=operation(data.key);if(!def)throw new Error('Unknown operational area');validateOperation(data.key,data.status,data.details);
 if(def.shipment&&!data.shipment_id)throw new Error('Link a container.');
 const details=JSON.parse(JSON.stringify(data.details));
 const row={reference:data.reference,status:data.status,company_id:data.company_id,supplier_id:data.supplier_id,shipment_id:data.shipment_id,sales_order_id:data.sales_order_id,amount:data.amount,currency:data.currency,details,updated_at:new Date().toISOString()};
 const q=data.id?context.supabase.from(def.table).update(row).eq('id',data.id):context.supabase.from(def.table).insert(row);
 const r=await q.select('id').single();if(r.error)throw new Error(r.error.message);return r.data;
});
export const operationAction=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({key:z.string(),id:z.string().regex(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/),action:z.enum(['retry','queue','deliver','export'])}).parse(d)).handler(async({data,context})=>{
 const def=operation(data.key);if(!def)throw new Error('Unknown area');
 const {data:r,error}=await context.supabase.from(def.table).select('*').eq('id',data.id).single();if(error)throw error;
 const details=(r.details??{}) as Record<string,unknown>;let status=r.status;let file:string|null=null;
 if(data.key==='sync'&&data.action==='retry'){const mapped=details['mapping_status']==='mapped';status=mapped?'demo_synced':'error';details['attempts']=Number(details['attempts']??0)+1;details['last_attempt']=new Date().toISOString();details['error']=mapped?'':'Map the record fields before retrying';details['mode']='demo';}
 else if(data.key==='messages'&&data.action==='queue'){validateOperation(data.key,r.status,details);status='demo_queued';details['queued_at']=new Date().toISOString();}
 else if(data.key==='messages'&&data.action==='deliver'&&r.status==='demo_queued'){status='demo_delivered';details['delivered_at']=new Date().toISOString();details['delivery_mode']='demo';}
 else if(data.key==='datev'&&data.action==='export'){
  validateOperation(data.key,r.status,details);const period=String(details['period']);const start=`${period}-01`;const end=new Date(`${start}T00:00:00Z`);end.setUTCMonth(end.getUTCMonth()+1);const until=end.toISOString().slice(0,10);let records:Record<string,unknown>[]=[];const kind=String(details['kind']);
  if(kind==='outbound_invoices'){const q=await context.supabase.from('invoices').select('number,document_type,amount,vat,currency,issued_at,due_date,company_id').gte('issued_at',start).lt('issued_at',until).order('issued_at').limit(1000);if(q.error)throw q.error;records=q.data;}
  else if(kind==='chilean_supplier_invoices'||kind==='non_eu_reverse_charge'){const q=await context.supabase.from('supplier_bills').select('number,amount,currency,issued_at,tax_treatment,supplier_id').gte('issued_at',start).lt('issued_at',until).order('issued_at').limit(1000);if(q.error)throw q.error;records=q.data.filter(x=>kind!=='non_eu_reverse_charge'||x.tax_treatment==='non_eu_reverse_charge');}
  else {const q=await context.supabase.from('customs_cases').select('reference,shipment_id,amount,currency,details').order('created_at').limit(1000);if(q.error)throw q.error;records=q.data.filter(x=>String((x.details as Record<string,unknown>)['assessment_date']??'').startsWith(period));}
  file=toCsv(records.map(x=>({demo:true,export_scope:kind,...x})));details['file_content']=file;details['record_count']=records.length;details['validated_at']=new Date().toISOString();details['validation']='demo_structure_only';status=records.length?'validated_demo':'validation_error';details['error']=records.length?'':'No records for this scope and period';
 }else throw new Error('Action is unavailable in this state');
 const u=await context.supabase.from(def.table).update({status,details:JSON.parse(JSON.stringify(details)),updated_at:new Date().toISOString()}).eq('id',r.id).select('id').single();if(u.error)throw u.error;return {status,file};
});
