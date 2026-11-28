import { searchProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";

export default async function Recherche({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const products = q ? await searchProducts({ q }) : [];
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Recherche de pièces</h1>
      <form className="mt-6 flex max-w-2xl gap-3">
        <input name="q" defaultValue={q} placeholder="Référence, nom de pièce, marque ou modèle du véhicule" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 outline-none focus:border-orange-500" />
        <button className="rounded-lg bg-orange-500 px-6 font-semibold hover:bg-orange-600">Rechercher</button>
      </form>
      {q && <p className="mt-6 text-slate-400">{products.length} résultat(s) pour « {q} »</p>}
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </main>
  );
}
