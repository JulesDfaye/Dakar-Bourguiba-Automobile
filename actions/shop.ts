"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { createOrderFromCart } from "@/services/orders";
import { nextNumber } from "@/lib/numbering";
import { logAudit } from "@/lib/audit";
import { BusinessError, available } from "@/lib/utils";

const back = (path: string, msg: string) => redirect(`${path}?erreur=${encodeURIComponent(msg)}`);

export async function addToCart(fd: FormData) {
  const parsed = z.object({ productId: z.string().min(1), quantity: z.coerce.number().int().min(1).max(999) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) back("/panier", "Donnees invalides.");
  const { productId, quantity } = parsed.data!;
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status !== "ACTIF") back("/boutique", "Produit introuvable.");
  const cart = (await getCart(true))!;
  const existing = await prisma.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
  const qty = (existing?.quantity ?? 0) + quantity;
  if (qty > available(product!)) back("/panier", `Stock disponible insuffisant (${available(product!)} max).`);
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    create: { cartId: cart.id, productId, quantity, unitPrice: product!.salePrice },
    update: { quantity: qty },
  });
  redirect("/panier");
}

export async function updateCartItem(fd: FormData) {
  const id = String(fd.get("itemId"));
  const qty = Number(fd.get("quantity"));
  const cart = await getCart();
  const item = await prisma.cartItem.findUnique({ where: { id }, include: { product: true } });
  if (!cart || !item || item.cartId !== cart.id) back("/panier", "Article introuvable.");
  if (!Number.isInteger(qty) || qty < 1) back("/panier", "Quantite invalide.");
  if (qty > available(item!.product)) back("/panier", `Stock disponible insuffisant (${available(item!.product)} max).`);
  await prisma.cartItem.update({ where: { id }, data: { quantity: qty } });
  revalidatePath("/panier");
}

export async function removeCartItem(fd: FormData) {
  const id = String(fd.get("itemId"));
  const cart = await getCart();
  if (cart) await prisma.cartItem.deleteMany({ where: { id, cartId: cart.id } });
  revalidatePath("/panier");
}

const orderSchema = z.object({
  name: z.string().min(2), phone: z.string().min(9), address: z.string().optional(),
  deliveryMethod: z.enum(["RETRAIT_GARAGE", "LIVRAISON"]),
  paymentMethod: z.enum(["WAVE", "ORANGE_MONEY", "PAIEMENT_LIVRAISON", "ESPECES", "VIREMENT_BANCAIRE"]),
  notes: z.string().optional(),
});

export async function placeOrder(fd: FormData) {
  const parsed = orderSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) back("/commande", "Verifiez vos coordonnees.");
  const d = parsed.data!;
  if (d.deliveryMethod === "LIVRAISON" && !d.address?.trim()) back("/commande", "Adresse de livraison obligatoire.");
  const compatible = d.deliveryMethod === "LIVRAISON" ? d.paymentMethod !== "ESPECES" : d.paymentMethod !== "PAIEMENT_LIVRAISON";
  if (!compatible) back("/commande", "Mode de paiement incompatible avec le mode de livraison.");
  const cart = await getCart();
  if (!cart) back("/panier", "Votre panier est vide.");
  const session = await auth();
  let reference = "";
  try {
    let customerId = session?.user?.id ? (await prisma.user.findUnique({ where: { id: session.user.id } }))?.customerId ?? null : null;
    if (!customerId) {
      const [first, ...rest] = d.name.trim().split(" ");
      const c = await prisma.customer.upsert({
        where: { phone: d.phone.trim() },
        update: {},
        create: { firstName: first, lastName: rest.join(" ") || first, phone: d.phone.trim(), address: d.address },
      });
      customerId = c.id;
    }
    const order = await createOrderFromCart({
      cartId: cart!.id, customerId, userId: session?.user?.id, deliveryMethod: d.deliveryMethod,
      paymentMethod: d.paymentMethod, address: d.address, notes: d.notes,
    });
    reference = order.reference;
  } catch (e) {
    if (e instanceof BusinessError) back("/commande", e.message);
    throw e;
  }
  redirect(`/commandes/${reference}?tel=${encodeURIComponent(d.phone.trim())}`);
}

const breakdownSchema = z.object({
  name: z.string().min(2), phone: z.string().min(9), vehicleType: z.string().min(2), plateNumber: z.string().optional(),
  location: z.string().min(3), problem: z.string().min(3), description: z.string().optional(),
});

export async function requestBreakdown(fd: FormData) {
  const parsed = breakdownSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) back("/depannage", "Renseignez nom, telephone, vehicule, localisation et panne.");
  const d = parsed.data!;
  const [first, ...rest] = d.name.trim().split(" ");
  const ref = await prisma.$transaction(async (tx) => {
    const c = await tx.customer.upsert({
      where: { phone: d.phone.trim() }, update: {},
      create: { firstName: first, lastName: rest.join(" ") || first, phone: d.phone.trim() },
    });
    const b = await tx.breakdown.create({
      data: { reference: await nextNumber(tx, "DEP"), customerId: c.id, vehicleType: d.vehicleType, plateNumber: d.plateNumber?.toUpperCase(), location: d.location, problem: d.problem, description: d.description },
    });
    await logAudit(tx, { action: "CREATE", entity: "Breakdown", entityId: b.id, details: b.reference });
    return b.reference;
  });
  redirect(`/depannage/suivi?ref=${ref}&tel=${encodeURIComponent(d.phone.trim())}`);
}
