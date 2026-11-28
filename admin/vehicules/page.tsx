import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createVehicle } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, Table, btn, input } from "@/components/ui";

export default async function Vehicules({ searchParams }: { searchParams: Promise<{ erreur?: string; q?: string }> }) {
  const { erreur, q } = await searchParams;
  const [vehicles, customers] = await Promise.all([
    prisma.vehicle.findMany({ where: q ? { OR: [{ plateNumber: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }, { model: { contains: q, mode: "insensitive" } }] } : undefined, include: { customer: true }, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.customer.findMany({ orderBy: { lastName: "asc" }, take: 500 }),
  ]);
  return (
    <>
      <PageTitle title="Véhicules" />
      <Alert message={erreur} />
      <Card title="Ajouter un véhicule" className="mb-6">
        <form action={createVehicle} className="grid gap-3 md:grid-cols-4">
          <Field label="Client *"><select name="customerId" required className={input}><option value="">—</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName} ({c.phone})</option>)}</select></Field>
          <Field label="Immatriculation *"><input name="plateNumber" required className={input} /></Field>
          <Field label="Marque *"><input name="brand" required className={input} /></Field>
          <Field label="Modèle *"><input name="model" required className={input} /></Field>
          <Field label="Année"><input name="year" type="number" className={input} /></Field>
          <Field label="Carburant"><input name="fuelType" className={input} /></Field>
          <Field label="Motorisation"><input name="engine" className={input} /></Field>
          <Field label="Kilométrage"><input name="mileage" type="number" className={input} /></Field>
          <Field label="N° de châssis"><input name="chassisNumber" className={input} /></Field>
          <div className="flex items-end"><button className={btn}>Ajouter</button></div>
        </form>
      </Card>
      <Card>
        <form className="mb-4"><input name="q" defaultValue={q} placeholder="Immatriculation, marque, modèle" className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 text-sm" /></form>
        <Table head={["Immat.", "Véhicule", "Client", "Km"]} empty={vehicles.length ? undefined : "Aucun véhicule."}>
          {vehicles.map((v) => <tr key={v.id}><td><Link className="text-blue-800 underline" href={`/admin/vehicules/${v.id}`}>{v.plateNumber}</Link></td><td>{v.brand} {v.model} {v.year}</td><td>{v.customer.firstName} {v.customer.lastName}</td><td>{v.mileage}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
