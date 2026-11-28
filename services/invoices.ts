import type { PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { nextNumber } from "@/lib/numbering";
import { logAudit } from "@/lib/audit";
import { computeTotals, invoiceStatus } from "@/lib/totals";
import { BusinessError } from "@/lib/utils";

/** Facture definitive a partir d'un dossier de reparation (pieces + main-d'oeuvre). */
export async function createInvoiceFromIntervention(interventionId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const it = await tx.intervention.findUnique({ where: { id: interventionId }, include: { parts: { include: { product: true } } } });
    if (!it) throw new BusinessError("Intervention introuvable.");
    const existing = await tx.invoice.findFirst({ where: { interventionId, status: { not: "ANNULEE" } } });
    if (existing) throw new BusinessError(`Une facture existe deja (${existing.reference}).`);
    const s = await tx.companySetting.findFirst();
    const lines: { productId: string | null; designation: string; quantity: number; unitPrice: number }[] = it.parts.map((p) => ({
      productId: p.productId, designation: p.product.name, quantity: p.quantity, unitPrice: Number(p.unitPrice),
    }));
    if (Number(it.laborCost) > 0) lines.push({ productId: null, designation: "Main-d'oeuvre", quantity: 1, unitPrice: Number(it.laborCost) });
    if (lines.length === 0) throw new BusinessError("Le dossier ne contient aucune ligne a facturer.");
    const taxRate = Number(s?.taxRate ?? 0);
    const t = computeTotals(lines, 0, taxRate);
    const reference = await nextNumber(tx, s?.invoicePrefix ?? "FAC");
    const inv = await tx.invoice.create({
      data: {
        reference, customerId: it.customerId, vehicleId: it.vehicleId, interventionId,
        subtotal: t.subtotal, taxRate, taxAmount: t.taxAmount, totalAmount: t.totalAmount,
        items: { create: lines.map((l) => ({ productId: l.productId, designation: l.designation, quantity: l.quantity, unitPrice: l.unitPrice, total: l.quantity * l.unitPrice })) },
      },
    });
    await logAudit(tx, { userId, action: "CREATE", entity: "Invoice", entityId: inv.id, details: reference });
    return inv;
  });
}

/** Une pro-forma est une estimation : la facture definitive est un document distinct, impayee a sa creation. */
export async function createInvoiceFromQuote(quoteId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const q = await tx.quote.findUnique({ where: { id: quoteId }, include: { items: true } });
    if (!q) throw new BusinessError("Document introuvable.");
    if (q.type === "DEVIS" && q.status !== "ACCEPTE" && q.status !== "CONVERTI") throw new BusinessError("Le devis doit etre accepte.");
    const dup = await tx.invoice.findFirst({ where: { quoteId, status: { not: "ANNULEE" } } });
    if (dup) throw new BusinessError(`Deja facture (${dup.reference}).`);
    const s = await tx.companySetting.findFirst();
    const reference = await nextNumber(tx, s?.invoicePrefix ?? "FAC");
    const inv = await tx.invoice.create({
      data: {
        reference, customerId: q.customerId, vehicleId: q.vehicleId, quoteId, interventionId: q.interventionId,
        subtotal: q.subtotal, discount: q.discount, taxRate: q.taxRate, taxAmount: q.taxAmount, totalAmount: q.totalAmount,
        items: { create: q.items.map((i) => ({ productId: i.productId, designation: i.designation, quantity: i.quantity, unitPrice: i.unitPrice, total: i.total })) },
      },
    });
    await logAudit(tx, { userId, action: "CREATE", entity: "Invoice", entityId: inv.id, details: `${reference} depuis ${q.reference}` });
    return inv;
  });
}

/** Reglements partiels autorises ; le reste a payer est recalcule et protege contre les conflits. */
export async function recordInvoicePayment(d: { invoiceId: string; amount: number; method: PaymentMethod; transactionId?: string }, userId: string) {
  if (!Number.isFinite(d.amount) || d.amount <= 0) throw new BusinessError("Montant invalide.");
  await prisma.$transaction(async (tx) => {
    const inv = await tx.invoice.findUnique({ where: { id: d.invoiceId } });
    if (!inv) throw new BusinessError("Facture introuvable.");
    if (inv.status === "ANNULEE") throw new BusinessError("Facture annulee.");
    const total = Number(inv.totalAmount);
    const due = total - Number(inv.paidAmount);
    if (d.amount > due) throw new BusinessError(`Le montant depasse le reste a payer (${due} XOF).`);
    const paid = Number(inv.paidAmount) + d.amount;
    const r = await tx.invoice.updateMany({ where: { id: inv.id, paidAmount: inv.paidAmount }, data: { paidAmount: paid, status: invoiceStatus(total, paid) } });
    if (r.count === 0) throw new BusinessError("Facture modifiee entre-temps, reessayez.");
    const p = await tx.payment.create({
      data: { reference: await nextNumber(tx, "REC"), invoiceId: inv.id, method: d.method, amount: d.amount, status: "VALIDE", paidAt: new Date(), recordedById: userId, transactionId: d.transactionId },
    });
    await logAudit(tx, { userId, action: "PAYMENT", entity: "Invoice", entityId: inv.id, details: `${p.reference} +${d.amount}` });
  });
}
