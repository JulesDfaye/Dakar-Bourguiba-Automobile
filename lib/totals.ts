export type Line = { quantity: number; unitPrice: number };

export function computeTotals(lines: Line[], discount = 0, taxRate = 0) {
  const subtotal = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const taxable = Math.max(subtotal - discount, 0);
  const taxAmount = Math.round((taxable * taxRate) / 100);
  return { subtotal, discount, taxAmount, totalAmount: taxable + taxAmount };
}

export function invoiceStatus(total: number, paid: number): "IMPAYEE" | "PARTIELLEMENT_PAYEE" | "PAYEE" {
  if (paid <= 0) return "IMPAYEE";
  return paid >= total ? "PAYEE" : "PARTIELLEMENT_PAYEE";
}
