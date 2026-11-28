import { prisma } from "@/lib/prisma";
import { createPurchaseAction, createSupplier, receivePurchaseAction } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, Table, btn, input } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function Fournisseurs({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const [suppliers, purchases] = await Promise.all([
    prisma.supplier.findMany({ include: { purchases: true }, orderBy: { name: "asc" } }),
    prisma.purchase.findMany({ include: { supplier: true, items: { include: { product: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <>
      <PageTitle title="Fournisseurs et achats" />
      <Alert message={erreur} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Nouveau fournisseur">
          <form action={createSupplier} className="grid gap-3 md:grid-cols-2">
            <Field label="Nom *"><input name="name" required className={input} /></Field><Field label="Téléphone"><input name="phone" className={input} /></Field>
            <Field label="Email"><input name="email" type="email" className={input} /></Field><Field label="Adresse"><input name="address" className={input} /></Field>
            <Field label="Produits fournis"><input name="products" className={input} /></Field><div className="flex items-end"><button className={btn}>Ajouter</button></div>
          </form>
        </Card>
        <Card title="Nouvelle commande fournisseur">
          <form action={createPurchaseAction} className="grid gap-3 md:grid-cols-2">
            <Field label="Fournisseur *"><select name="supplierId" required className={input}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Référence produit *"><input name="reference" required className={input} /></Field>
            <Field label="Quantité *"><input name="quantity" type="number" min="1" required className={input} /></Field>
            <Field label="Prix d’achat unitaire *"><input name="unitPrice" type="number" min="0" required className={input} /></Field>
            <div><button className={btn}>Commander</button></div>
          </form>
        </Card>
      </div>
      <Card title="Achats et réceptions" className="mt-6">
        <Table head={["N°", "Date", "Fournisseur", "Produit", "Montant", "Statut", ""]} empty={purchases.length ? undefined : "Aucun achat."}>
          {purchases.map((p) => (
            <tr key={p.id}><td>{p.reference}</td><td>{formatDate(p.createdAt)}</td><td>{p.supplier.name}</td><td>{p.items.map((i) => `${i.product.reference} ×${i.quantity}`).join(", ")}</td><td>{formatXOF(p.totalAmount)}</td><td>{label(p.status)}</td>
              <td>{p.status === "COMMANDEE" && <form action={receivePurchaseAction}><input type="hidden" name="id" value={p.id} /><button className={btn}>Réceptionner</button></form>}</td></tr>
          ))}
        </Table>
      </Card>
      <Card title="Fournisseurs" className="mt-6">
        <Table head={["Nom", "Téléphone", "Email", "Achats", "Total commandé"]}>
          {suppliers.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.phone}</td><td>{s.email}</td><td>{s.purchases.length}</td><td>{formatXOF(s.purchases.reduce((t, p) => t + Number(p.totalAmount), 0))}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
