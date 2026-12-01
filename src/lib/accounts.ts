import { supabase } from "@/integrations/supabase/client";

/** Records a payment and sets the invoice to paid or part paid from the new balance. */
export async function recordPayment(inv: { id: string; gross: number; paid: number }, amount: number, method: string, paidAt: string) {
  const { data, error } = await supabase.from("payments").insert({ invoice_id: inv.id, amount, method, paid_at: paidAt }).select("id").single();
  if (error) throw error;
  const balance = inv.gross - inv.paid - amount;
  const u = await supabase.from("invoices").update({ status: balance <= 0.005 ? "paid" : "part_paid" }).eq("id", inv.id);
  if (u.error) throw u.error;
  return data.id;
}
