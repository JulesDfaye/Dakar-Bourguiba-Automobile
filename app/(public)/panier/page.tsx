import Link from "next/link";
import { getCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";
import { updateCartItem, removeCartItem } from "@/app/actions/shop";
import { formatXOF, unitPrice, available } from "@/lib/utils";

export default async function PanierPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const cart = await getCart();
  const items = cart
    ? await prisma.cartItem.findMany({ where: { cartId: cart.id }, include: { product: { include: { images: { take: 1, orderBy: { isMain: "desc" } } } } }, orderBy: { id: "asc" } })
    : [];
  const subtotal = items.reduce((s, i) => s + unitPrice(i.product) * i.quantity, 0);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Mon panier</h1>
      {erreur && <p className="mt-4 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">{erreur}</p>}
      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-slate-900 p-10 text-center">
          <p>Votre panier est vide.</p>
          <Link href="/boutique" className="mt-5 inline-block rounded-lg bg-orange-500 px-6 py-3 font-semibold">Retour à la boutique</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {items.map((i) => (
            <div key={i.id} className="flex flex-col gap-4 rounded-2xl bg-slate-900 p-4 sm:flex-row sm:items-center">
              <div className="h-20 w-20 overflow-hidden rounded-xl bg-slate-800">
                {i.product.images[0] ? <img src={i.product.images[0].url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-2xl">🔧</div>}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{i.product.name}</p>
                <p className="text-sm text-slate-400">Réf. {i.product.reference} • {formatXOF(unitPrice(i.product))} l’unité • {available(i.product)} dispo</p>
              </div>
              <form action={updateCartItem} className="flex gap-2">
                <input type="hidden" name="itemId" value={i.id} />
                <input type="number" name="quantity" min={1} defaultValue={i.quantity} className="w-20 rounded-lg border border-slate-700 bg-slate-800 px-2 py-2" />
                <button className="rounded-lg border border-white/20 px-3 text-sm hover:bg-white/10">OK</button>
              </form>
              <p className="w-32 text-right font-bold text-orange-400">{formatXOF(unitPrice(i.product) * i.quantity)}</p>
              <form action={removeCartItem}>
                <input type="hidden" name="itemId" value={i.id} />
                <button className="text-sm text-red-400 hover:underline">Supprimer</button>
              </form>
            </div>
          ))}
          <div className="rounded-2xl bg-slate-900 p-6">
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold">Sous-total</span>
              <span className="text-2xl font-bold text-orange-400">{formatXOF(subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">Les frais de livraison éventuels sont ajoutés à la validation.</p>
            <Link href="/commande" className="mt-5 block rounded-xl bg-orange-500 px-6 py-3 text-center font-semibold hover:bg-orange-600">Valider ma commande</Link>
          </div>
        </div>
      )}
    </main>
  );
}
