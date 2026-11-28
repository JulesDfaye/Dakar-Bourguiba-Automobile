import { prisma } from "@/lib/prisma";
import { createQuoteAction } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, btn, input } from "@/components/ui";

export default async function NouveauDevis({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const [customers, vehicles] = await Promise.all([
    prisma.customer.findMany({ orderBy: { lastName: "asc" }, take: 500 }),
    prisma.vehicle.findMany({ orderBy: { plateNumber: "asc" }, take: 500 }),
  ]);
  return (
    <>
      <PageTitle title="Nouveau devis / pro-forma" />
      <Alert message={erreur} />
      <Card>
        <form action={createQuoteAction} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Type"><select name="type" className={input}><option value="DEVIS">Devis</option><option value="PROFORMA">Facture pro-forma</option></select></Field>
            <Field label="Client *"><select name="customerId" required className={input}><option value="">—</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}</select></Field>
            <Field label="Véhicule (requis pour convertir en réparation)"><select name="vehicleId" className={input}><option value="">—</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} — {v.brand} {v.model}</option>)}</select></Field>
            <Field label="Validité (jours)"><input name="validDays" type="number" defaultValue={15} className={input} /></Field>
          </div>
          <p className="text-sm text-slate-500">Lignes : indiquez une référence de pièce (prix auto) ou une désignation libre (ex. main-d’œuvre, sans référence).</p>
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="grid gap-2 md:grid-cols-6">
              <input name={`ref${n}`} placeholder="Réf. pièce" className={input} />
              <input name={`designation${n}`} placeholder="Désignation" className={`${input} md:col-span-2`} />
              <input name={`qty${n}`} type="number" min="1" placeholder="Qté" defaultValue={1} className={input} />
              <input name={`price${n}`} type="number" min="0" placeholder="Prix unitaire" className={`${input} md:col-span-2`} />
            </div>
          ))}
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Remise (FCFA)"><input name="discount" type="number" min="0" defaultValue={0} className={input} /></Field>
            <Field label="Conditions de paiement"><input name="paymentTerms" className={input} /></Field>
            <Field label="Observations"><input name="notes" className={input} /></Field>
          </div>
          <button className={btn}>Créer</button>
        </form>
      </Card>
    </>
  );
}
