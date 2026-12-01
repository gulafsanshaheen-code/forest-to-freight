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
