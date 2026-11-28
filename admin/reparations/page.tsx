import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createInterventionAction } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, Table, btn, input } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function Reparations({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const [list, vehicles, services] = await Promise.all([
    prisma.intervention.findMany({ include: { customer: true, vehicle: true }, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.vehicle.findMany({ include: { customer: true }, orderBy: { plateNumber: "asc" }, take: 500 }),
    prisma.service.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="Réparations et entretien" />
      <Alert message={erreur} />
      <Card title="Nouveau dossier" className="mb-6">
        <form action={createInterventionAction} className="grid gap-3 md:grid-cols-3">
          <Field label="Véhicule (client) *">
            <select name="vehicleId" required className={input}>
              <option value="">—</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} — {v.customer.firstName} {v.customer.lastName}</option>)}
            </select>
          </Field>
          <Field label="Prestation"><select name="serviceId" className={input}><option value="">—</option>{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Kilométrage"><input name="mileage" type="number" className={input} /></Field>
          <Field label="Panne / problème *"><input name="problem" required className={input} /></Field>
          <Field label="Mécanicien responsable"><input name="mechanicName" className={input} /></Field>
          <div className="flex items-end"><button className={btn}>Ouvrir le dossier</button></div>
        </form>
      </Card>
      <Card>
        <Table head={["Dossier", "Réception", "Client", "Véhicule", "Statut", "Total"]} empty={list.length ? undefined : "Aucun dossier."}>
          {list.map((i) => <tr key={i.id}><td><Link className="text-blue-800 underline" href={`/admin/reparations/${i.id}`}>{i.reference}</Link></td><td>{formatDate(i.receivedAt)}</td><td>{i.customer.firstName} {i.customer.lastName}</td><td>{i.vehicle.plateNumber}</td><td>{label(i.status)}</td><td>{formatXOF(i.totalAmount)}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
