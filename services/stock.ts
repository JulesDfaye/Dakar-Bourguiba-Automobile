import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { BusinessError } from "@/lib/utils";

export async function stockEntry(productId: string, quantity: number, note: string | undefined, userId: string) {
  if (!Number.isInteger(quantity) || quantity <= 0) throw new BusinessError("Quantite invalide.");
  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id: productId }, data: { stock: { increment: quantity } } });
    await tx.stockMovement.create({ data: { productId, type: "ENTREE", quantity, note, userId } });
    await logAudit(tx, { userId, action: "STOCK_ENTRY", entity: "Product", entityId: productId, details: `+${quantity}` });
  });
}

export async function stockAdjust(productId: string, newQty: number, note: string | undefined, userId: string) {
  if (!Number.isInteger(newQty) || newQty < 0) throw new BusinessError("Quantite invalide.");
  await prisma.$transaction(async (tx) => {
    const p = await tx.product.findUnique({ where: { id: productId } });
    if (!p) throw new BusinessError("Produit introuvable.");
    if (newQty < p.reserved) throw new BusinessError(`Impossible : ${p.reserved} unite(s) sont reservees par des commandes.`);
    await tx.product.update({ where: { id: productId }, data: { stock: newQty } });
    await tx.stockMovement.create({ data: { productId, type: "AJUSTEMENT", quantity: newQty - p.stock, note: note ?? "Inventaire", userId } });
    await logAudit(tx, { userId, action: "STOCK_ADJUST", entity: "Product", entityId: productId, details: `${p.stock} -> ${newQty}` });
  });
}
