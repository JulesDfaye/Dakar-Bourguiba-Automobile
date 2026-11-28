import { prisma } from "@/lib/prisma";
import { nextNumber } from "@/lib/numbering";
import { logAudit } from "@/lib/audit";
import { BusinessError } from "@/lib/utils";

export async function createPurchase(d: { supplierId: string; productId: string; quantity: number; unitPrice: number; notes?: string }, userId: string) {
  if (d.quantity <= 0 || d.unitPrice < 0) throw new BusinessError("Valeurs invalides.");
  await prisma.$transaction(async (tx) => {
    const reference = await nextNumber(tx, "ACH");
    const total = d.quantity * d.unitPrice;
    const p = await tx.purchase.create({
      data: { reference, supplierId: d.supplierId, totalAmount: total, notes: d.notes, items: { create: [{ productId: d.productId, quantity: d.quantity, unitPrice: d.unitPrice, totalAmount: total }] } },
    });
    await logAudit(tx, { userId, action: "CREATE", entity: "Purchase", entityId: p.id, details: reference });
  });
}

/** La reception entre les quantites en stock et met a jour le prix d'achat. */
export async function receivePurchase(id: string, userId: string) {
  await prisma.$transaction(async (tx) => {
    const p = await tx.purchase.findUnique({ where: { id }, include: { items: true } });
    if (!p) throw new BusinessError("Achat introuvable.");
    if (p.status === "RECEPTIONNEE" || p.status === "ANNULEE") throw new BusinessError("Achat deja traite.");
    for (const it of p.items) {
      await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity }, purchasePrice: it.unitPrice } });
      await tx.stockMovement.create({ data: { productId: it.productId, type: "ENTREE", quantity: it.quantity, purchaseId: id, userId, note: p.reference } });
    }
    await tx.purchase.update({ where: { id }, data: { status: "RECEPTIONNEE", receivedAt: new Date() } });
    await logAudit(tx, { userId, action: "RECEIVE", entity: "Purchase", entityId: id, details: p.reference });
  });
}
