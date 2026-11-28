import type { QuoteStatus, QuoteType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { nextNumber } from "@/lib/numbering";
import { logAudit } from "@/lib/audit";
import { computeTotals } from "@/lib/totals";
import { BusinessError } from "@/lib/utils";

export type QuoteLineInput = { designation: string; quantity: number; unitPrice: number; productId?: string | null };

export async function createQuote(
  d: { type: QuoteType; customerId: string; vehicleId?: string; discount: number; notes?: string; paymentTerms?: string; validDays: number; lines: QuoteLineInput[] },
  userId: string
) {
  if (d.lines.length === 0) throw new BusinessError("Ajoutez au moins une ligne.");
  return prisma.$transaction(async (tx) => {
    const s = await tx.companySetting.findFirst();
    const taxRate = Number(s?.taxRate ?? 0);
    const t = computeTotals(d.lines, d.discount, taxRate);
    const prefix = d.type === "PROFORMA" ? s?.proformaPrefix ?? "PRO" : s?.quotePrefix ?? "DEV";
    const reference = await nextNumber(tx, prefix);
    const q = await tx.quote.create({
      data: {
        reference, type: d.type, customerId: d.customerId, vehicleId: d.vehicleId || null,
        validUntil: new Date(Date.now() + d.validDays * 86400000),
        subtotal: t.subtotal, discount: t.discount, taxRate, taxAmount: t.taxAmount, totalAmount: t.totalAmount,
        notes: d.notes, paymentTerms: d.paymentTerms,
        items: { create: d.lines.map((l) => ({ designation: l.designation, quantity: l.quantity, unitPrice: l.unitPrice, total: l.quantity * l.unitPrice, productId: l.productId ?? null })) },
      },
    });
    await logAudit(tx, { userId, action: "CREATE", entity: "Quote", entityId: q.id, details: reference });
    return q;
  });
}

export async function setQuoteStatus(id: string, status: QuoteStatus, userId: string) {
  await prisma.$transaction(async (tx) => {
    const q = await tx.quote.findUnique({ where: { id } });
    if (!q) throw new BusinessError("Document introuvable.");
    if (q.status === "CONVERTI") throw new BusinessError("Document deja converti.");
    await tx.quote.update({ where: { id }, data: { status } });
    await logAudit(tx, { userId, action: "STATUS", entity: "Quote", entityId: id, details: `${q.status} -> ${status}` });
  });
}

/** Devis accepte -> ordre de reparation. Les lignes sans piece deviennent la main-d'oeuvre. */
export async function convertQuoteToIntervention(id: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const q = await tx.quote.findUnique({ where: { id }, include: { items: true } });
    if (!q) throw new BusinessError("Document introuvable.");
    if (q.status !== "ACCEPTE") throw new BusinessError("Seul un devis accepte peut etre converti.");
    if (!q.vehicleId) throw new BusinessError("Associez un vehicule au devis avant conversion.");
    if (q.interventionId) throw new BusinessError("Deja converti.");
    const labor = q.items.filter((i) => !i.productId).reduce((s, i) => s + Number(i.total), 0);
    const ref = await nextNumber(tx, "REP");
    const it = await tx.intervention.create({
      data: {
        reference: ref, customerId: q.customerId, vehicleId: q.vehicleId, status: "EN_REPARATION",
        problem: q.notes || `Reparation selon ${q.reference}`,
        workToDo: q.items.map((i) => `${i.designation} (x${i.quantity})`).join("\n"),
        laborCost: labor, totalAmount: labor,
      },
    });
    await tx.quote.update({ where: { id }, data: { status: "CONVERTI", interventionId: it.id } });
    await logAudit(tx, { userId, action: "CONVERT", entity: "Quote", entityId: id, details: `${q.reference} -> ${ref}` });
    return it;
  });
}
