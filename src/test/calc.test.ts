import { describe, expect, it } from "vitest";
import { ageBucket, allocateLanded, invoiceAmounts, linesTotal, marginEstimate, matchBankLine, parseCsv, progressByDates, shipmentProfit, toCsv, volumeFromDims,containerCapacity,paymentSchedule,creditCheck,containerMargin,convert } from "@/lib/calc";

describe("volume helper", () => {
  it("m³ from length × width × thickness × pieces, plus cubic feet", () => {
    expect(volumeFromDims(4800, 100, 47, 100)).toEqual({ m3: 2.256, cuft: 79.67 });
  });
});
describe("quote totals and margin", () => {
  it("converts each line into the quote currency", () => {
    expect(linesTotal([{ volume_m3: 10, unit_price: 100, currency: "USD" }, { volume_m3: 10, unit_price: 100, currency: "EUR" }], "EUR")).toBeCloseTo(1920);
  });
  it("margin vs average lot cost", () => {
    const r = marginEstimate([{ species: "Radiata pine", volume_m3: 10, unit_price: 300, currency: "EUR" }], { 'radiata pine': 200 });
    expect(r.margin).toBe(1000);
    expect(r.pct).toBeCloseTo(33.33, 1);
  });
});
describe("VAT", () => {
  it("German domestic demo invoices use 19% VAT", () => expect(invoiceAmounts(1000, "Germany")).toMatchObject({ rate: 19, vat: 190, gross: 1190 }));
  it("cross-border treatment starts at zero pending accounts review", () => expect(invoiceAmounts(1000, "Netherlands")).toMatchObject({ rate: 0, vat: 0, gross: 1000 }));
});
describe('40ft High-Cube container',()=>{
 it('calculates packs times pieces and remaining geometric capacity',()=>expect(containerCapacity([{length_mm:4000,width_mm:100,thickness_mm:50,packs:20,pieces_per_pack:100}])).toEqual({volume:40,remaining:36.3,exceeded:false}));
 it('blocks an over-capacity load',()=>expect(containerCapacity([{length_mm:4000,width_mm:100,thickness_mm:50,packs:40,pieces_per_pack:100}])).toEqual({volume:80,remaining:0,exceeded:true}));
});
describe('40/60 invoicing',()=>{
 it('creates 40% down payment and 60% final',()=>expect(paymentSchedule(25000)).toEqual({down:10000,final:15000}));
 it('rounding preserves every cent',()=>{const s=paymentSchedule(100.01);expect(s).toEqual({down:40,final:60.01});expect(Math.round((s.down+s.final)*100)).toBe(10001)});
});
describe('trade credit blocking',()=>{
 it('allows an order at the credit limit',()=>expect(creditCheck(50000,30000,20000)).toEqual({allowed:true,remaining:0}));
 it('blocks any order above available insured credit',()=>expect(creditCheck(50000,30000,20000.01).allowed).toBe(false));
});
describe('USD/EUR controlling',()=>{
 it('converts dollars to euros with the explicit demo rate',()=>expect(convert(10000,'USD','EUR')).toBe(9200));
 it('subtracts converted purchase and landed costs exactly',()=>expect(containerMargin(30000,20000,[{amount:2000,currency:'USD'},{amount:1260,currency:'EUR'}],0.92)).toEqual({purchaseEur:18400,landedEur:3100,profit:8500,pct:8500/30000*100}));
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
