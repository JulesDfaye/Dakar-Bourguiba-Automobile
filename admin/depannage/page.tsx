import { prisma } from "@/lib/prisma";
import { createBreakdownAdmin, updateBreakdown } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, btn, input } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

const statuses = ["APPEL_RECU", "EN_COURS", "TERMINE", "ANNULE"];

export default async function DepannageAdmin({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const [list, customers] = await Promise.all([
    prisma.breakdown.findMany({ include: { customer: true }, orderBy: { callAt: "desc" }, take: 100 }),
    prisma.customer.findMany({ orderBy: { lastName: "asc" }, take: 500 }),
  ]);
  return (
    <>
      <PageTitle title="Dépannages" />
      <Alert message={erreur} />
      <Card title="Enregistrer un appel" className="mb-6">
        <form action={createBreakdownAdmin} className="grid gap-3 md:grid-cols-3">
          <Field label="Client *"><select name="customerId" required className={input}><option value="">—</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName} ({c.phone})</option>)}</select></Field>
          <Field label="Type de véhicule *"><input name="vehicleType" required className={input} /></Field>
          <Field label="Immatriculation"><input name="plateNumber" className={input} /></Field>
          <Field label="Localisation *"><input name="location" required className={input} /></Field>
          <Field label="Nature de la panne *"><input name="problem" required className={input} /></Field>
          <Field label="Dépanneur affecté"><input name="assignedTo" className={input} /></Field>
          <div><button className={btn}>Enregistrer</button></div>
        </form>
      </Card>
      <div className="space-y-4">
        {list.map((b) => (
          <Card key={b.id}>
            <p className="font-semibold">{b.reference} — {b.customer.firstName} {b.customer.lastName} ({b.customer.phone})</p>
            <p className="text-sm text-slate-500">{formatDate(b.callAt)} • {b.vehicleType} {b.plateNumber} • {b.location} • {b.problem} • Total : {formatXOF(b.totalAmount)}</p>
            <form action={updateBreakdown} className="mt-3 grid gap-2 md:grid-cols-6">
              <input type="hidden" name="id" value={b.id} />
              <select name="status" defaultValue={b.status} className={input}>{statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
              <input name="assignedTo" defaultValue={b.assignedTo ?? ""} placeholder="Dépanneur" className={input} />
              <input name="travelFee" type="number" min="0" defaultValue={Number(b.travelFee)} title="Frais de déplacement" className={input} />
              <input name="serviceCost" type="number" min="0" defaultValue={Number(b.serviceCost)} title="Coût du dépannage" className={input} />
              <button className={btn}>Mettre à jour</button>
            </form>
          </Card>
        ))}
      </div>
    </>
  );
}
