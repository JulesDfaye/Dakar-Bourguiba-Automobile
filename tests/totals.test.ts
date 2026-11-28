import { describe, it, expect } from "vitest";
import { computeTotals, invoiceStatus } from "@/lib/totals";
import { unitPrice } from "@/lib/utils";

describe("totaux", () => {
  it("calcule remise et taxe", () => {
    const t = computeTotals([{ quantity: 2, unitPrice: 10000 }, { quantity: 1, unitPrice: 5000 }], 5000, 18);
    expect(t.subtotal).toBe(25000);
    expect(t.taxAmount).toBe(3600);
    expect(t.totalAmount).toBe(23600);
  });
  it("gere les statuts de facture", () => {
    expect(invoiceStatus(1000, 0)).toBe("IMPAYEE");
    expect(invoiceStatus(1000, 400)).toBe("PARTIELLEMENT_PAYEE");
    expect(invoiceStatus(1000, 1000)).toBe("PAYEE");
  });
  it("applique la promotion", () => {
    expect(unitPrice({ salePrice: 10000, promotionRate: 10 })).toBe(9000);
    expect(unitPrice({ salePrice: 10000, promotionRate: null })).toBe(10000);
  });
});
