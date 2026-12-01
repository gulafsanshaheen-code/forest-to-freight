export const INCOTERMS = ["EXW", "FCA", "FOB", "CFR", "CIF", "DAP", "DDP"] as const;
export const FORMS = ["Sawn", "Planed (PAR)", "Sheet", "Kiln dried", "Treated"] as const;
export const QUOTE_STATUSES = ["draft", "sent", "accepted"] as const;
export const PO_FLOW = ["draft", "confirmed", "shipped", "received"] as const;
export const YARDS = ["Tilbury", "Hull", "Grangemouth"] as const;
export const COST_KINDS = ["Freight", "Insurance", "Duty", "Port", "Haulage", "Clearing"] as const;
export const COMPLIANCE_ITEMS: Record<string, string> = {
  phytosanitary: "Phytosanitary certificate", treatment: "Treatment record (ISPM 15 / heat)", legality: "Legality evidence", fsc_pefc: "FSC / PEFC claim evidence", cites: "CITES permit",
};
export const COMPLIANCE_STATUSES = ["missing", "pending", "complete"] as const;
/** Total available volume per species below this shows a low stock alert. */
export const LOW_STOCK_M3 = 20;
export const SELLER = {
  address: "Unit 4, Riverside Timber Wharf, Tilbury, Essex RM18 7XX, United Kingdom",
  vat: "GB 000 0000 00 (demo)",
  bank: "Demo Bank plc · Sort 00-00-00 · Acc 00000000 · IBAN GB00 DEMO 0000 0000 0000 00",
};
