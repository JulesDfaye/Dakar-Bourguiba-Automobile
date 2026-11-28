import { createProduct } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, btn, input } from "@/components/ui";

export default async function NouveauProduit({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <>
      <PageTitle title="Nouveau produit" />
      <Alert message={erreur} />
      <Card>
        <form action={createProduct} className="grid gap-4 md:grid-cols-2">
          <Field label="Référence *"><input name="reference" required className={input} /></Field>
          <Field label="Nom *"><input name="name" required className={input} /></Field>
          <Field label="Catégorie * (créée si nouvelle)"><input name="category" required className={input} /></Field>
          <Field label="Marque du fabricant"><input name="brand" className={input} /></Field>
          <Field label="Prix d’achat (FCFA)"><input name="purchasePrice" type="number" min="0" defaultValue={0} className={input} /></Field>
          <Field label="Prix de vente (FCFA)"><input name="salePrice" type="number" min="0" defaultValue={0} className={input} /></Field>
          <Field label="Stock initial"><input name="stock" type="number" min="0" defaultValue={0} className={input} /></Field>
          <Field label="Seuil d’alerte"><input name="minStock" type="number" min="0" defaultValue={0} className={input} /></Field>
          <Field label="URL de l’image principale (ou téléversez après création)"><input name="imageUrl" type="url" className={input} /></Field>
          <Field label="Description"><textarea name="description" rows={3} className={input} /></Field>
          <div className="md:col-span-2"><button className={btn}>Créer le produit</button></div>
        </form>
      </Card>
    </>
  );
}
