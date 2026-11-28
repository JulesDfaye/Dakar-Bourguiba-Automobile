import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getCart(create = false) {
  const session = await auth();
  const store = await cookies();
  const sid = store.get("cart_session")?.value;
  const uid = session?.user?.id;
  let cart = null;

  if (uid) {
    cart = await prisma.cart.findUnique({ where: { userId: uid } });
    if (!cart && sid) {
      const guest = await prisma.cart.findUnique({ where: { sessionId: sid } });
      if (guest && !guest.userId) cart = await prisma.cart.update({ where: { id: guest.id }, data: { userId: uid } });
    }
  } else if (sid) {
    cart = await prisma.cart.findUnique({ where: { sessionId: sid } });
  }

  if (!cart && create) {
    if (uid) cart = await prisma.cart.create({ data: { userId: uid } });
    else {
      const id = crypto.randomUUID();
      cart = await prisma.cart.create({ data: { sessionId: id } });
      store.set("cart_session", id, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30 });
    }
  }
  return cart;
}
