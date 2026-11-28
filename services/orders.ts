import type { DeliveryMethod, OrderStatus, PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { nextNumber } from "@/lib/numbering";
import { logAudit } from "@/lib/audit";
import { BusinessError, unitPrice } from "@/lib/utils";

type NewOrder = {
  cartId: string;
  customerId: string;
  userId?: string | null;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  address?: string;
  notes?: string;
};

/** Reserve le stock de facon atomique, cree la commande et le paiement en attente. */
export async function createOrderFromCart(input: NewOrder) {
  return prisma.$transaction(
    async (tx) => {
      const cart = await tx.cart.findUnique({ where: { id: input.cartId }, include: { items: { include: { product: true } } } });
      if (!cart || cart.items.length === 0) throw new BusinessError("Votre panier est vide.");
      const settings = await tx.companySetting.findFirst();

      let subtotal = 0;
      const lines: { productId: string; quantity: number; unitPrice: number; total: number }[] = [];
      for (const item of cart.items) {
        if (item.product.status !== "ACTIF") throw new BusinessError(`${item.product.name} n'est plus disponible.`);
        const done = await tx.$executeRaw`UPDATE "products" SET "reserved" = "reserved" + ${item.quantity} WHERE "id" = ${item.productId} AND "stock" - "reserved" >= ${item.quantity}`;
        if (done === 0) throw new BusinessError(`Stock insuffisant pour ${item.product.name}.`);
        const price = unitPrice(item.product);
        subtotal += price * item.quantity;
        lines.push({ productId: item.productId, quantity: item.quantity, unitPrice: price, total: price * item.quantity });
      }

      const taxRate = Number(settings?.taxRate ?? 0);
      const taxAmount = Math.round((subtotal * taxRate) / 100);
      const deliveryFee = input.deliveryMethod === "LIVRAISON" ? Number(settings?.deliveryFee ?? 0) : 0;
      const total = subtotal + taxAmount + deliveryFee;
      const reference = await nextNumber(tx, settings?.orderPrefix ?? "CMD");

      const order = await tx.order.create({
        data: {
          reference,
          customerId: input.customerId,
          deliveryMethod: input.deliveryMethod,
          shippingAddress: input.address,
          deliveryFee,
          subtotal,
          taxAmount,
          totalAmount: total,
          notes: input.notes,
          items: { create: lines },
        },
      });
      await tx.payment.create({
        data: { reference: await nextNumber(tx, "PAY"), orderId: order.id, method: input.paymentMethod, amount: total },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await logAudit(tx, { userId: input.userId, action: "CREATE", entity: "Order", entityId: order.id, details: `${reference} - ${total} XOF` });
      return order;
    },
    { timeout: 20000 }
  );
}

/** Annulation : libere les reservations. Livraison : deduit le stock reel. */
export async function updateOrderStatus(orderId: string, status: OrderStatus, userId: string) {
  return prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
      if (!order) throw new BusinessError("Commande introuvable.");
      if (order.status === "ANNULEE" || order.status === "LIVREE") throw new BusinessError("Cette commande est cloturee.");
      if (order.status === status) return order;

      if (status === "ANNULEE") {
        for (const it of order.items) {
          const n = await tx.$executeRaw`UPDATE "products" SET "reserved" = "reserved" - ${it.quantity} WHERE "id" = ${it.productId} AND "reserved" >= ${it.quantity}`;
          if (n === 0) throw new BusinessError("Incoherence de reservation detectee.");
        }
        await tx.payment.updateMany({ where: { orderId, status: "EN_ATTENTE" }, data: { status: "ECHOUE" } });
      }
      if (status === "LIVREE") {
        for (const it of order.items) {
          const n = await tx.$executeRaw`UPDATE "products" SET "stock" = "stock" - ${it.quantity}, "reserved" = "reserved" - ${it.quantity} WHERE "id" = ${it.productId} AND "stock" >= ${it.quantity} AND "reserved" >= ${it.quantity}`;
          if (n === 0) throw new BusinessError("Stock insuffisant pour livrer la commande.");
          await tx.stockMovement.create({ data: { productId: it.productId, type: "VENTE", quantity: it.quantity, orderId, userId, note: order.reference } });
        }
      }
      const updated = await tx.order.update({ where: { id: orderId }, data: { status } });
      await logAudit(tx, { userId, action: "STATUS", entity: "Order", entityId: orderId, details: `${order.status} -> ${status}` });
      return updated;
    },
    { timeout: 20000 }
  );
}

/** Un paiement n'est valide que par un utilisateur autorise, jamais sur simple declaration du client. */
export async function validateOrderPayment(paymentId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!p || p.status !== "EN_ATTENTE") throw new BusinessError("Paiement introuvable ou deja traite.");
    await tx.payment.update({ where: { id: paymentId }, data: { status: "VALIDE", paidAt: new Date(), recordedById: userId } });
    await logAudit(tx, { userId, action: "VALIDATE_PAYMENT", entity: "Payment", entityId: paymentId, details: `${p.reference} - ${p.amount}` });
  });
}
