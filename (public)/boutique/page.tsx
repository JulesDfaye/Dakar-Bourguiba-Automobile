import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { searchProducts, type CatalogParams } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";

const f = "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-orange-500";

export default async function Boutique({ searchParams }: { searchParams: Promise<CatalogParams & { erreur?: string }> }) {
  const sp = await searchParams;
  const [products, categories, brands] = await Promise.all([
    searchProducts(sp),
    prisma.productCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Boutique de pièces détachées</h1>
      {sp.erreur && <p className="mt-4 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">{sp.erreur}</p>}
      <form className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-slate-900 p-4 md:grid-cols-6">
        <input name="q" defaultValue={sp.q} placeholder="Nom, référence, marque de véhicule..." className={`${f} md:col-span-2`} />
        <select name="categorie" defaultValue={sp.categorie ?? ""} className={f}>
          <option value="">Toutes catégories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select name="marque" defaultValue={sp.marque ?? ""} className={f}>
          <option value="">Toutes marques</option>
          {brands.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}
        </select>
        <input name="prixMin" type="number" min="0" defaultValue={sp.prixMin} placeholder="Prix min (FCFA)" className={f} />
        <input name="prixMax" type="number" min="0" defaultValue={sp.prixMax} placeholder="Prix max (FCFA)" className={f} />
        <select name="tri" defaultValue={sp.tri ?? ""} className={`${f} md:col-span-2`}>
          <option value="">Plus récents</option>
          <option value="popularite">Popularité (ventes)</option>
          <option value="nouveautes">Nouveautés</option>
          <option value="prix-asc">Prix croissant</option>
          <option value="prix-desc">Prix décroissant</option>
        </select>
        <button className="rounded-lg bg-orange-500 px-4 py-2 font-semibold hover:bg-orange-600 md:col-span-2">Appliquer</button>
        <Link href="/boutique" className="rounded-lg border border-white/20 px-4 py-2 text-center hover:bg-white/10 md:col-span-2">Réinitialiser</Link>
      </form>
      <p className="mt-6 text-slate-400">{products.length} produit(s)</p>
      {products.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-slate-900 p-10 text-center text-slate-400">Aucun produit trouvé.</p>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </main>
  );
}
