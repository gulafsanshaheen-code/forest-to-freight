import { describe, expect, it } from "vitest";
import { visibleModules } from "@/config/modules";

describe("module visibility by role", () => {
  it("sales does not see invoices or payments", () => {
    const keys = visibleModules(["sales"]).map((m) => m.key);
    expect(keys).not.toContain("invoices");
    expect(keys).not.toContain("payments");
  });
  it("accounts sees invoices", () => {
    expect(visibleModules(["accounts"]).map((m) => m.key)).toContain("invoices");
  });
});

import { canWrite } from "@/config/modules";
describe("write permissions", () => {
  it("only admin and logistics can edit shipments", () => {
    expect(canWrite(["logistics"], "shipments")).toBe(true);
    expect(canWrite(["sales"], "shipments")).toBe(false);
  });
  it("sales can edit deals and contacts", () => {
    expect(canWrite(["sales"], "deals")).toBe(true);
    expect(canWrite(["sales"], "contacts")).toBe(true);
    expect(canWrite(["yard"], "deals")).toBe(false);
  });
});

import { nextShipmentStep } from "@/config/ports";
describe("shipment status flow", () => {
  it("moves booked to at sea and raises progress", () => {
    expect(nextShipmentStep("booked", 0)).toEqual({ status: "at_sea", progress: 10 });
  });
  it("delivered means 100% and stays delivered", () => {
    expect(nextShipmentStep("customs", 85)).toEqual({ status: "delivered", progress: 100 });
    expect(nextShipmentStep("delivered", 100)).toEqual({ status: "delivered", progress: 100 });
  });
});

import { moveCard, probabilityFor } from "@/config/deals";
describe("pipeline moves", () => {
  const cards = [
    { id: "a", stage: "lead" as const, position: 0 },
    { id: "b", stage: "lead" as const, position: 1 },
    { id: "c", stage: "quote" as const, position: 0 },
  ];
  it("moving a card into another stage places it and closes the gap behind it", () => {
    const changed = moveCard(cards, "a", "quote", 0);
    expect(changed).toContainEqual({ id: "a", stage: "quote", position: 0 });
    expect(changed).toContainEqual({ id: "c", stage: "quote", position: 1 });
    expect(changed).toContainEqual({ id: "b", stage: "lead", position: 0 });
  });
  it("won is 100% and lost is 0%", () => {
    expect(probabilityFor("won", 40)).toBe(100);
    expect(probabilityFor("lost", 40)).toBe(0);
    expect(probabilityFor("quote", 40)).toBe(40);
  });
});
