import { describe, it, expect } from "vitest";
import { buildPdf, type DocData } from "@/lib/pdf";
import type { CompanySetting } from "@prisma/client";

const settings = {
  companyName: "DAKAR BOURGUIBA AUTOMOBILE", address: "Dakar", phone1: "77 340 57 57", phone2: "77 316 78 78", email: "x@y.sn", ninea: "0011656242",
  logoUrl: null, stampUrl: null, signatureUrl: null, showStamp: true, showSignature: true,
  stampX: 330, stampY: 110, stampWidth: 120, signatureX: 455, signatureY: 110, signatureWidth: 100,
} as unknown as CompanySetting;

const base: DocData = {
  kind: "FACTURE", number: "FAC-2026-00001", issueDate: new Date(),
  customer: { name: "Aïssatou Diop", phone: "77 000 00 00" }, vehicle: { plate: "DK-123-AB", label: "Toyota Corolla" },
  items: Array.from({ length: 60 }, (_, i) => ({ designation: `Pièce n°${i} avec une désignation assez longue pour forcer le retour à la ligne œ é à`, quantity: 2, unitPrice: 12500, total: 25000 })),
  subtotal: 1500000, discount: 0, taxRate: 0, taxAmount: 0, total: 1500000, paid: 500000, due: 1000000, statusLabel: "Partiellement payée",
};

describe("pdf", () => {
  it("genere une facture multi-pages", async () => {
    const bytes = await buildPdf(base, settings);
    expect(Buffer.from(bytes.slice(0, 4)).toString()).toBe("%PDF");
    expect(bytes.length).toBeGreaterThan(2000);
  });
  it("genere une pro-forma", async () => {
    const bytes = await buildPdf({ ...base, kind: "PROFORMA", items: base.items.slice(0, 2), validUntil: new Date() }, settings);
    expect(bytes.length).toBeGreaterThan(1500);
  });
});
