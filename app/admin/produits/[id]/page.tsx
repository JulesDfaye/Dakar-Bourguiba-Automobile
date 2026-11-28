import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { addCompatibility, addProductImage, updateProduct } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, Table, btn, input } from "@/components/ui";

export default async function ProduitDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const p = await prisma.product.findUnique({ where: { id }, include: { images: true, compatibilities: true, stockMovements: { orderBy: { createdAt: "desc" }, take: 10 } } });
  if (!p) notFound();
  const margin = Number(p.salePrice) - Number(p.purchasePrice);
  return (
    <>
      <PageTitle title={`${p.reference} — ${p.name}`} />
      <Alert message={erreur} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`Informations (marge unitaire : ${margin} FCFA)`}>
          <form action={updateProduct} className="space-y-3">
            <input type="hidden" name="id" value={p.id} />
            <Field label="Nom"><input name="name" defaultValue={p.name} required className={input} /></Field>
            <Field label="Description"><textarea name="description" defaultValue={p.description ?? ""} rows={3} className={input} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prix d’achat"><input name="purchasePrice" type="number" defaultValue={Number(p.purchasePrice)} className={input} /></Field>
              <Field label="Prix de vente"><input name="salePrice" type="number" defaultValue={Number(p.salePrice)} className={input} /></Field>
              <Field label="Seuil d’alerte"><input name="minStock" type="number" defaultValue={p.minStock} className={input} /></Field>
              <Field label="Promotion (%)"><input name="promotionRate" type="number" step="0.01" defaultValue={p.promotionRate ? Number(p.promotionRate) : ""} className={input} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isFeatured" defaultChecked={p.isFeatured} /> Produit populaire</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isNew" defaultChecked={p.isNew} /> Nouveauté</label>
            <Field label="Statut"><select name="status" defaultValue={p.status} className={input}><option value="ACTIF">Actif</option><option value="INACTIF">Inactif</option></select></Field>
            <button className={btn}>Enregistrer</button>
          </form>
          <p className="mt-3 text-xs text-slate-500">Le stock se modifie uniquement via la page Stocks (traçabilité).</p>
        </Card>
        <div className="space-y-6">
          <Card title="Images">
            <div className="mb-3 flex flex-wrap gap-2">{p.images.map((i) => <img key={i.id} src={i.url} alt="" className="h-16 w-16 rounded object-cover" />)}</div>
            <form action={addProductImage} className="flex gap-2"><input type="hidden" name="id" value={p.id} /><input name="url" type="url" required placeholder="https://..." className={input} /><button className={btn}>Ajouter</button></form>
          </Card>
          <Card title="Compatibilité véhicules">
            <ul className="mb-3 list-disc pl-5 text-sm">{p.compatibilities.map((c) => <li key={c.id}>{c.make} {c.model} {c.yearFrom ?? ""}{c.yearTo ? `-${c.yearTo}` : ""}</li>)}</ul>
            <form action={addCompatibility} className="grid grid-cols-2 gap-2">
              <input type="hidden" name="id" value={p.id} />
              <input name="make" required placeholder="Marque (Toyota)" className={input} /><input name="model" placeholder="Modèle (Corolla)" className={input} />
              <input name="yearFrom" type="number" placeholder="Année de" className={input} /><input name="yearTo" type="number" placeholder="Année à" className={input} />
              <button className={btn}>Ajouter</button>
            </form>
          </Card>
          <Card title="Derniers mouvements">
            <Table head={["Date", "Type", "Qté", "Note"]}>{p.stockMovements.map((m) => <tr key={m.id}><td>{m.createdAt.toLocaleDateString("fr-FR")}</td><td>{m.type}</td><td>{m.quantity}</td><td>{m.note}</td></tr>)}</Table>
          </Card>
        </div>
      </div>
    </>
  );
}
