import { describe, expect, it } from "vitest";
import { ageBucket, allocateLanded, invoiceAmounts, linesTotal, marginEstimate, matchBankLine, parseCsv, progressByDates, shipmentProfit, toCsv, volumeFromDims } from "@/lib/calc";

describe("volume helper", () => {
  it("m³ from length × width × thickness × pieces, plus cubic feet", () => {
    expect(volumeFromDims(4800, 100, 47, 100)).toEqual({ m3: 2.256, cuft: 79.67 });
  });
});
describe("quote totals and margin", () => {
  it("converts each line into the quote currency", () => {
    expect(linesTotal([{ volume_m3: 10, unit_price: 100, currency: "GBP" }, { volume_m3: 10, unit_price: 100, currency: "EUR" }], "GBP")).toBeCloseTo(1850);
  });
  it("margin vs average lot cost", () => {
    const r = marginEstimate([{ species: "Spruce", volume_m3: 10, unit_price: 300, currency: "GBP" }], { spruce: 200 });
    expect(r.margin).toBe(1000);
    expect(r.pct).toBeCloseTo(33.33, 1);
  });
});
describe("VAT", () => {
  it("UK sales carry 20% VAT", () => expect(invoiceAmounts(1000, "United Kingdom")).toMatchObject({ rate: 20, vat: 200, gross: 1200 }));
  it("exports are zero-rated", () => expect(invoiceAmounts(1000, "Ireland")).toMatchObject({ rate: 0, vat: 0, gross: 1000 }));
});
describe("landed cost allocation", () => {
  const lots = [{ id: "a", volume_m3: 30, weight_kg: 100, unit_cost: 100 }, { id: "b", volume_m3: 10, weight_kg: 300, unit_cost: 300 }];
  it("by volume", () => expect(allocateLanded(lots, 400, "volume").map((x) => x.allocated)).toEqual([300, 100]));
  it("by weight", () => expect(allocateLanded(lots, 400, "weight").map((x) => x.allocated)).toEqual([100, 300]));
  it("by value, and unit cost after", () => {
    const r = allocateLanded(lots, 600, "value");
    expect(r.map((x) => x.allocated)).toEqual([300, 300]);
    expect(r[0]?.after).toBe(110);
  });
});
describe("ageing and progress", () => {
  const today = new Date("2026-06-30");
  it("buckets by days overdue", () => {
    expect(ageBucket("2026-07-05", today)).toBe("Current");
    expect(ageBucket("2026-06-10", today)).toBe("1–30");
    expect(ageBucket("2026-03-01", today)).toBe("90+");
  });
  it("ship position between ETD and ETA", () => expect(progressByDates("2026-06-20", "2026-07-10", today)).toBe(50));
});
describe("profit per shipment", () => {
  it("revenue minus purchase minus landed cost", () => expect(shipmentProfit(1000, 600, 150)).toEqual({ profit: 250, pct: 25 }));
});
describe("CSV and bank matching", () => {
  it("round-trips quoted cells", () => expect(parseCsv(toCsv([{ a: 'x, "y"', b: 2 }]))).toEqual([["a", "b"], ['x, "y"', "2"]]));
  it("matches by invoice number, then unique amount", () => {
    const inv = [{ id: "1", number: "INV-1001", balance: 500 }, { id: "2", number: "INV-1002", balance: 750 }];
    expect(matchBankLine({ amount: 1, reference: "inv-1002", description: "" }, inv)?.invoice.id).toBe("2");
    expect(matchBankLine({ amount: 500, reference: null, description: "Payment" }, inv)?.how).toBe("amount");
    expect(matchBankLine({ amount: 9, reference: null, description: "x" }, inv)).toBeNull();
  });
});
import { certState } from "@/lib/calc";
describe("certificate expiry alerts", () => {
  const today = new Date("2026-06-30");
  it("expired, expiring within 30 days, valid", () => {
    expect(certState("2026-06-29", today)).toBe("expired");
    expect(certState("2026-07-20", today)).toBe("expiring");
    expect(certState("2026-09-30", today)).toBe("valid");
  });
});
