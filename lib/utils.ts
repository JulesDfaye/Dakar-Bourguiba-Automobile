export class BusinessError extends Error {}

export const formatXOF = (v: unknown) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "XOF", maximumFractionDigits: 0 }).format(Number(v ?? 0));

export const formatDate = (d: Date | string | null | undefined) =>
  d ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Dakar" }).format(new Date(d)) : "-";

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function unitPrice(p: { salePrice: unknown; promotionRate: unknown }) {
  const base = Number(p.salePrice);
  const rate = Number(p.promotionRate ?? 0);
  return Math.round(rate > 0 ? base * (1 - rate / 100) : base);
}

export const available = (p: { stock: number; reserved: number }) => Math.max(p.stock - p.reserved, 0);

export function stockLabel(p: { stock: number; reserved: number; minStock: number }) {
  const a = available(p);
  if (a <= 0) return { label: "Rupture", cls: "text-red-400" };
  if (a <= p.minStock) return { label: "Faible stock", cls: "text-yellow-400" };
  return { label: "Disponible", cls: "text-green-400" };
}

export const label = (s: string) => s.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
