import Link from "next/link";
import { addToCart } from "@/app/actions/shop";
import { formatXOF, stockLabel, unitPrice, available } from "@/lib/utils";

type P = {
  id: string; slug: string; name: string; reference: string; salePrice: unknown; promotionRate: unknown;
  stock: number; reserved: number; minStock: number;
  category: { name: string }; brand: { name: string } | null; images: { url: string }[];
};

export function ProductCard({ p }: { p: P }) {
  const price = unitPrice(p);
  const promo = Number(p.promotionRate ?? 0) > 0;
  const st = stockLabel(p);
  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-slate-900 p-4 transition hover:border-orange-500/60">
      <Link href={`/boutique/${p.slug}`} className="mb-4 block h-44 overflow-hidden rounded-xl bg-slate-800">
        {p.images[0] ? <img src={p.images[0].url} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-5xl">🔧</div>}
      </Link>
      <p className="text-xs text-slate-400">{p.category.name}{p.brand ? ` • ${p.brand.name}` : ""}</p>
      <Link href={`/boutique/${p.slug}`} className="mt-1 line-clamp-2 font-semibold hover:text-orange-400">{p.name}</Link>
      <p className="text-xs text-slate-500">Réf. {p.reference}</p>
      <div className="mt-3">
        {promo && <p className="text-sm text-slate-400 line-through">{formatXOF(p.salePrice)} <span className="text-orange-400 no-underline">-{Number(p.promotionRate)}%</span></p>}
        <p className="text-lg font-bold text-orange-400">{formatXOF(price)}</p>
      </div>
      <p className={`mt-1 text-xs ${st.cls}`}>{st.label} • {available(p)} en stock</p>
      <form action={addToCart} className="mt-4">
        <input type="hidden" name="productId" value={p.id} />
        <input type="hidden" name="quantity" value="1" />
        <button disabled={available(p) <= 0} className="w-full rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40">
          Ajouter au panier
        </button>
      </form>
    </div>
  );
}
