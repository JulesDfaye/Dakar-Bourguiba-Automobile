import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCart } from "@/lib/cart";
import { placeOrder } from "@/app/actions/shop";
import { formatXOF, unitPrice } from "@/lib/utils";

export default async function Commande({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const cart = await getCart();
  const items = cart ? await prisma.cartItem.findMany({ where: { cartId: cart.id }, include: { product: true } }) : [];
  if (items.length === 0) redirect("/panier");
  const session = await auth();
  const user = session?.user?.id ? await prisma.user.findUnique({ where: { id: session.user.id }, include: { customer: true } }) : null;
  const s = await prisma.companySetting.findFirst();
  const subtotal = items.reduce((t, i) => t + unitPrice(i.product) * i.quantity, 0);
  const fee = Number(s?.deliveryFee ?? 0);

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-3">
      <form action={placeOrder} className="space-y-4 lg:col-span-2">
        <h1 className="text-3xl font-bold">Valider ma commande</h1>
        {erreur && <p className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">{erreur}</p>}
        <input name="name" required placeholder="Nom complet" defaultValue={user ? `${user.customer?.firstName ?? ""} ${user.customer?.lastName ?? ""}`.trim() : ""} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500" />
        <input name="phone" required placeholder="Téléphone / WhatsApp" defaultValue={user?.phone ?? ""} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500" />
        <select name="deliveryMethod" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500">
          <option value="RETRAIT_GARAGE">Retrait au garage (gratuit)</option>
          <option value="LIVRAISON">Livraison ({formatXOF(fee)})</option>
        </select>
        <textarea name="address" placeholder="Adresse de livraison (obligatoire en cas de livraison)" rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500" />
        <select name="paymentMethod" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500">
          <option value="PAIEMENT_LIVRAISON">Paiement à la livraison</option>
          <option value="ESPECES">Espèces en boutique</option>
          <option value="WAVE">Wave (validation manuelle)</option>
          <option value="ORANGE_MONEY">Orange Money (validation manuelle)</option>
          <option value="VIREMENT_BANCAIRE">Virement bancaire</option>
        </select>
        <textarea name="notes" placeholder="Remarques (facultatif)" rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500" />
        <p className="text-xs text-slate-400">Wave et Orange Money : votre commande reste « en attente » tant que notre équipe n’a pas confirmé la réception du paiement.</p>
        <button className="w-full rounded-xl bg-orange-500 px-6 py-3 font-semibold hover:bg-orange-600">Confirmer la commande</button>
      </form>
      <aside className="h-fit rounded-2xl bg-slate-900 p-6">
        <h2 className="font-semibold">Récapitulatif</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-2"><span>{i.product.name} × {i.quantity}</span><span>{formatXOF(unitPrice(i.product) * i.quantity)}</span></li>
          ))}
        </ul>
        <p className="mt-4 flex justify-between border-t border-white/10 pt-4 font-bold"><span>Sous-total</span><span className="text-orange-400">{formatXOF(subtotal)}</span></p>
      </aside>
    </main>
  );
}
