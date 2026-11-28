import type { Prisma } from "@prisma/client";

export async function nextNumber(tx: Prisma.TransactionClient, prefix: string) {
  const year = new Date().getFullYear();
  const key = `${prefix}-${year}`;
  const c = await tx.counter.upsert({ where: { key }, create: { key, value: 1 }, update: { value: { increment: 1 } } });
  return `${prefix}-${year}-${String(c.value).padStart(5, "0")}`;
}
