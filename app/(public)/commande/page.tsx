import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCart } from "@/lib/cart";
import { unitPrice } from "@/lib/utils";
import { CheckoutForm } from "@/components/checkout-form";

export default async function Commande({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const cart = await getCart();
  const items = cart ? await prisma.cartItem.findMany({ where: { cartId: cart.id }, include: { product: true }, orderBy: { id: "asc" } }) : [];
  if (items.length === 0) redirect("/panier");

  const session = await auth();
  const user = session?.user?.id ? await prisma.user.findUnique({ where: { id: session.user.id }, include: { customer: true } }) : null;
  const s = await prisma.companySetting.findFirst();

  const lines = items.map((i) => ({ id: i.id, name: i.product.name, quantity: i.quantity, total: unitPrice(i.product) * i.quantity }));
  return (
    <CheckoutForm
      items={lines}
      subtotal={lines.reduce((t, l) => t + l.total, 0)}
      taxRate={Number(s?.taxRate ?? 0)}
      deliveryFee={Number(s?.deliveryFee ?? 0)}
      zones={s?.deliveryZones}
      error={erreur}
      defaults={{ name: user?.customer ? `${user.customer.firstName} ${user.customer.lastName}`.trim() : "", phone: user?.phone ?? "" }}
    />
  );
}
