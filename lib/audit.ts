import type { Prisma } from "@prisma/client";

export async function logAudit(
  tx: Prisma.TransactionClient,
  p: { userId?: string | null; action: string; entity: string; entityId?: string; details?: string }
) {
  await tx.auditLog.create({ data: { userId: p.userId ?? null, action: p.action, entity: p.entity, entityId: p.entityId, details: p.details } });
}
