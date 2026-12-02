import { supabase } from "@/integrations/supabase/client";
import { addDays, docNumber } from "./calc";

/** Creates a draft quote for a lead (one line from the lead's species and volume) and returns its id. */
export async function createQuoteFromDeal(deal: { id: string; company_id: string; species: string | null; volume_m3: number; value: number }) {
  const { data: q, error } = await supabase.from("quotes").insert({
    number: docNumber("Q"), company_id: deal.company_id, deal_id: deal.id, status: "draft", total: deal.value, valid_until: addDays(30), currency: "EUR",
  }).select("id").single();
  if (error) throw error;
  if (deal.species) {
    const vol = Number(deal.volume_m3) || 1;
    const { error: e2 } = await supabase.from("quote_lines").insert({ quote_id: q.id, species: deal.species, volume_m3: vol, unit_price: Math.round(Number(deal.value) / vol), currency: "EUR" });
    if (e2) throw e2;
  }
  return q.id;
}
