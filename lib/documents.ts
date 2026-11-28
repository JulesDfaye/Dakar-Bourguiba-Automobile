import { prisma } from "@/lib/prisma";
import { buildPdf, type DocData, type PdfOptions } from "@/lib/pdf";
import { label } from "@/lib/utils";

export type DocKind = "facture" | "devis";

async function settings() {
  return prisma.companySetting.upsert({ where: { id: "settings" }, update: {}, create: { id: "settings" } });
}

async function loadInvoice(id: string) {
  const inv = await prisma.invoice.findUnique({ where: { id }, include: { customer: true, items: true, payments: { where: { status: "VALIDE" } } } });
  if (!inv) return null;
  const v = inv.vehicleId ? await prisma.vehicle.findUnique({ where: { id: inv.vehicleId } }) : null;
  const total = Number(inv.totalAmount);
  const paid = Number(inv.paidAmount);
  const data: DocData = {
    kind: "FACTURE", number: inv.reference, issueDate: inv.issueDate, validUntil: null,
    customer: { name: `${inv.customer.firstName} ${inv.customer.lastName}`, phone: inv.customer.phone, address: inv.customer.address, email: inv.customer.email },
    vehicle: v ? { plate: v.plateNumber, label: `${v.brand} ${v.model} ${v.year ?? ""}`.trim(), mileage: v.mileage } : null,
    items: inv.items.map((i) => ({ designation: i.designation, quantity: i.quantity, unitPrice: Number(i.unitPrice), total: Number(i.total) })),
    subtotal: Number(inv.subtotal), discount: Number(inv.discount), taxRate: Number(inv.taxRate), taxAmount: Number(inv.taxAmount), total,
    paid, due: Math.max(total - paid, 0), statusLabel: label(inv.status),
    paymentMethods: [...new Set(inv.payments.map((p) => label(p.method)))], notes: inv.notes,
  };
  return { data, customerId: inv.customerId, draft: false };
}

async function loadQuote(id: string) {
  const q = await prisma.quote.findUnique({ where: { id }, include: { customer: true, vehicle: true, items: true } });
  if (!q) return null;
  const data: DocData = {
    kind: q.type === "PROFORMA" ? "PROFORMA" : "DEVIS", number: q.reference, issueDate: q.issueDate, validUntil: q.validUntil,
    customer: { name: `${q.customer.firstName} ${q.customer.lastName}`, phone: q.customer.phone, address: q.customer.address, email: q.customer.email },
    vehicle: q.vehicle ? { plate: q.vehicle.plateNumber, label: `${q.vehicle.brand} ${q.vehicle.model} ${q.vehicle.year ?? ""}`.trim(), mileage: q.vehicle.mileage } : null,
    items: q.items.map((i) => ({ designation: i.designation, quantity: i.quantity, unitPrice: Number(i.unitPrice), total: Number(i.total) })),
    subtotal: Number(q.subtotal), discount: Number(q.discount), taxRate: Number(q.taxRate), taxAmount: Number(q.taxAmount), total: Number(q.totalAmount),
    notes: q.notes, terms: q.paymentTerms,
  };
  return { data, customerId: q.customerId, draft: q.status === "BROUILLON" };
}

export async function renderDocument(kind: DocKind, id: string, opts: PdfOptions = {}) {
  const loaded = kind === "facture" ? await loadInvoice(id) : await loadQuote(id);
  if (!loaded) return null;
  const bytes = await buildPdf(loaded.data, await settings(), opts);
  return { bytes, filename: `${loaded.data.number}.pdf`, customerId: loaded.customerId, draft: loaded.draft };
}

export async function renderSample(opts: PdfOptions = {}) {
  const data: DocData = {
    kind: "FACTURE", number: "FAC-APERCU-00001", issueDate: new Date(), sample: true,
    customer: { name: "Client Exemple", phone: "77 000 00 00", address: "Dakar" },
    vehicle: { plate: "DK-000-AA", label: "Toyota Corolla 2015", mileage: 120000 },
    items: [
      { designation: "Plaquettes de frein avant", quantity: 1, unitPrice: 25000, total: 25000 },
      { designation: "Main-d’œuvre", quantity: 1, unitPrice: 10000, total: 10000 },
    ],
    subtotal: 35000, discount: 0, taxRate: 0, taxAmount: 0, total: 35000, paid: 10000, due: 25000, statusLabel: "Partiellement payée", paymentMethods: ["Espèces"],
    notes: "Document d’aperçu : données fictives pour vérifier la mise en page, le cachet et la signature.",
  };
  return buildPdf(data, await settings(), opts);
}

export function pdfResponse(bytes: Uint8Array, filename: string, download: boolean) {
  return new Response(Buffer.from(bytes) as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
