import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { productInclude } from "@/lib/catalog";
import { addToCart } from "@/app/actions/shop";
import { formatXOF, stockLabel, unitPrice, available } from "@/lib/utils";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await prisma.product.findUnique({ where: { slug }, include: { ...productInclude, compatibilities: true } });
  if (!p || p.status !== "ACTIF") notFound();
  const price = unitPrice(p);
  const promo = Number(p.promotionRate ?? 0) > 0;
  const st = stockLabel(p);
  const av = available(p);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <nav className="mb-6 text-sm text-slate-400"><Link href="/boutique" className="hover:text-orange-400">Boutique</Link> / {p.name}</nav>
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
          <div className="h-80 overflow-hidden rounded-xl bg-slate-800">
            {p.images[0] ? <img src={p.images[0].url} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-6xl">🔧</div>}
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {p.images.map((i) => <img key={i.id} src={i.url} alt="" className="h-20 w-full rounded-lg object-cover" />)}
            </div>
          )}
        </div>
        <div>
          <p className="text-sm text-slate-400">{p.category.name}{p.brand ? ` • ${p.brand.name}` : ""}</p>
          <h1 className="mt-2 text-3xl font-bold">{p.name}</h1>
          <p className="mt-1 text-slate-400">Référence : {p.reference}</p>
          <div className="mt-5">
            {promo && <p className="text-slate-400 line-through">{formatXOF(p.salePrice)} (-{Number(p.promotionRate)}%)</p>}
            <p className="text-3xl font-bold text-orange-400">{formatXOF(price)}</p>
          </div>
          <p className={`mt-3 font-semibold ${st.cls}`}>{st.label} — {av} unité(s) disponible(s)</p>
          {p.description && <p className="mt-5 whitespace-pre-line rounded-2xl bg-slate-900 p-5 text-slate-300">{p.description}</p>}
          {p.compatibilities.length > 0 && (
            <div className="mt-5 rounded-2xl bg-slate-900 p-5">
              <h2 className="font-semibold">Compatibilité véhicules</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-300">
                {p.compatibilities.map((c) => (
                  <li key={c.id}>{c.make} {c.model ?? ""} {c.yearFrom ? `(${c.yearFrom}${c.yearTo ? `-${c.yearTo}` : "+"})` : ""}</li>
                ))}
              </ul>
            </div>
          )}
          <form action={addToCart} className="mt-6 flex gap-3">
            <input type="hidden" name="productId" value={p.id} />
            <input type="number" name="quantity" min={1} max={Math.max(av, 1)} defaultValue={1} className="w-28 rounded-lg border border-slate-700 bg-slate-800 px-3 py-3" />
            <button disabled={av <= 0} className="flex-1 rounded-lg bg-orange-500 px-6 py-3 font-semibold hover:bg-orange-600 disabled:opacity-40">Ajouter au panier</button>
          </form>
        </div>
      </div>
    </main>
  );
}
