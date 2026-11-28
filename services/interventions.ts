import type { InterventionStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { nextNumber } from "@/lib/numbering";
import { logAudit } from "@/lib/audit";
import { BusinessError, unitPrice } from "@/lib/utils";

export async function createIntervention(
  d: { customerId: string; vehicleId: string; serviceId?: string; problem: string; mileage?: number; mechanicName?: string },
  userId: string
) {
  return prisma.$transaction(async (tx) => {
    const v = await tx.vehicle.findUnique({ where: { id: d.vehicleId } });
    if (!v || v.customerId !== d.customerId) throw new BusinessError("Ce vehicule n'appartient pas a ce client.");
    const ref = await nextNumber(tx, "REP");
    const i = await tx.intervention.create({ data: { reference: ref, ...d } });
    if (d.mileage) await tx.vehicle.update({ where: { id: d.vehicleId }, data: { mileage: d.mileage } });
    await logAudit(tx, { userId, action: "CREATE", entity: "Intervention", entityId: i.id, details: ref });
    return i;
  });
}

async function recompute(tx: Prisma.TransactionClient, id: string) {
  const parts = await tx.interventionPart.aggregate({ where: { interventionId: id }, _sum: { total: true } });
  const it = await tx.intervention.findUniqueOrThrow({ where: { id } });
  const partsCost = Number(parts._sum.total ?? 0);
  await tx.intervention.update({ where: { id }, data: { partsCost, totalAmount: partsCost + Number(it.laborCost) } });
}

/** Une piece utilisee sort immediatement du stock (sortie tracee). */
export async function addInterventionPart(interventionId: string, productId: string, quantity: number, userId: string) {
  if (!Number.isInteger(quantity) || quantity <= 0) throw new BusinessError("Quantite invalide.");
  await prisma.$transaction(async (tx) => {
    const it = await tx.intervention.findUnique({ where: { id: interventionId } });
    if (!it) throw new BusinessError("Intervention introuvable.");
    if (it.status === "ANNULEE" || it.status === "VEHICULE_LIVRE") throw new BusinessError("Dossier cloture.");
    const p = await tx.product.findUnique({ where: { id: productId } });
    if (!p) throw new BusinessError("Piece introuvable.");
    const n = await tx.$executeRaw`UPDATE "products" SET "stock" = "stock" - ${quantity} WHERE "id" = ${productId} AND "stock" - "reserved" >= ${quantity}`;
    if (n === 0) throw new BusinessError(`Stock disponible insuffisant pour ${p.name}.`);
    const price = unitPrice(p);
    await tx.interventionPart.create({ data: { interventionId, productId, quantity, unitPrice: price, total: price * quantity } });
    await tx.stockMovement.create({ data: { productId, type: "UTILISATION_INTERVENTION", quantity, interventionId, userId, note: it.reference } });
    await recompute(tx, interventionId);
    await logAudit(tx, { userId, action: "ADD_PART", entity: "Intervention", entityId: interventionId, details: `${p.reference} x${quantity}` });
  });
}

export async function removeInterventionPart(partId: string, userId: string) {
  await prisma.$transaction(async (tx) => {
    const part = await tx.interventionPart.findUnique({ where: { id: partId }, include: { intervention: true } });
    if (!part) throw new BusinessError("Ligne introuvable.");
    if (part.intervention.status === "VEHICULE_LIVRE") throw new BusinessError("Dossier cloture.");
    await tx.product.update({ where: { id: part.productId }, data: { stock: { increment: part.quantity } } });
    await tx.stockMovement.create({ data: { productId: part.productId, type: "RETOUR", quantity: part.quantity, interventionId: part.interventionId, userId, note: "Piece retiree du dossier" } });
    await tx.interventionPart.delete({ where: { id: partId } });
    await recompute(tx, part.interventionId);
    await logAudit(tx, { userId, action: "REMOVE_PART", entity: "Intervention", entityId: part.interventionId });
  });
}

export async function updateIntervention(
  id: string,
  d: { diagnosis?: string; workToDo?: string; laborCost: number; status: InterventionStatus; mechanicName?: string; expectedDelivery?: Date | null },
  userId: string
) {
  await prisma.$transaction(async (tx) => {
    await tx.intervention.update({ where: { id }, data: d });
    await recompute(tx, id);
    await logAudit(tx, { userId, action: "UPDATE", entity: "Intervention", entityId: id, details: d.status });
  });
}
