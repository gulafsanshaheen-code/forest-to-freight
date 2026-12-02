import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { shipmentProfit, toGbp } from "./calc";

/** Revenue (actual allocated sales value only) minus purchase (linked POs) minus landed cost, per shipment, in EUR. */
export const profitQuery = queryOptions({
  queryKey: ["profit"],
  queryFn: async () => {
    const { data, error } = await supabase.from("shipments").select(
      "id, reference, direction, status, eta, usd_eur_rate, sales_orders!shipments_sales_order_id_fkey(total,currency), purchase_orders!purchase_orders_shipment_id_fkey(total, currency), shipment_costs(amount, fx_to_eur), inventory_lots(volume_m3, allocated_m3, products(list_price), lot_allocations(volume_m3, sales_order_lines(unit_price, currency)))",
    ).order("eta");
    if (error) throw error;
    return data.map((s) => {
      let revenue = 0, estimated = false;
      for (const l of s.inventory_lots) {
        for (const a of l.lot_allocations) if (a.sales_order_lines) revenue += toGbp(Number(a.volume_m3) * Number(a.sales_order_lines.unit_price), a.sales_order_lines.currency);
        const free = Number(l.volume_m3) - Number(l.allocated_m3);
        if (free > 0) estimated = true;
      }
      if(s.sales_orders){revenue=toGbp(Number(s.sales_orders.total),s.sales_orders.currency);estimated=false;}
      const rate=Number(s.usd_eur_rate);
      const purchaseUsd=s.purchase_orders.filter(p=>p.currency==='USD').reduce((sum,p)=>sum+Number(p.total),0);
      const purchase = s.purchase_orders.reduce((sum, p) => sum + Number(p.total)*(p.currency==='USD'?rate:1), 0);
      const landed = s.shipment_costs.reduce((sum, c) => sum + Number(c.amount) * Number(c.fx_to_eur), 0);
      const { profit, pct } = shipmentProfit(revenue, purchase, landed);
      return { id: s.id, reference: s.reference, direction: s.direction, status: s.status, revenue, purchase, purchaseUsd, rate, landed, profit, pct, estimated };
    });
  },
});
