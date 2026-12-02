export const INCOTERMS = ["CIF Hamburg", "DDP customer address", "FOB Chile"] as const;
export const FORMS = ["Sawn", "Planed (PAR)", "Sheet", "Kiln dried", "Treated"] as const;
export const QUOTE_STATUSES = ["draft", "sent", "accepted"] as const;
export const PO_FLOW = ["draft", "confirmed", "shipped", "received"] as const;
export const YARDS = ["Chile loading", "Hamburg hub", "Direct customer delivery"] as const;
export const COST_KINDS = ["Ocean freight", "Insurance", "Customs", "Port handling", "Final trucking"] as const;
export const COMPLIANCE_ITEMS: Record<string, string> = {
  phytosanitary: "Phytosanitary certificate", treatment: "Treatment record (ISPM 15 / heat)", legality: "Legality evidence", fsc_pefc: "FSC / PEFC claim evidence", cites: "CITES permit",
};
export const COMPLIANCE_STATUSES = ["missing", "pending", "complete"] as const;
/** Total available volume per species below this shows a low stock alert. */
export const LOW_STOCK_M3 = 20;
export const SELLER = {
  address: "Hamburg, Germany · Demo address — replace before commercial use",
  vat: "DE VAT ID pending · Demo",
  bank: "Demo Handelsbank · IBAN DE00 DEMO 0000 0000 0000 00 · BIC DEMODEHHXXX",
};
