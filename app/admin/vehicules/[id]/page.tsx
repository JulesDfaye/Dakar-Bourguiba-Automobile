import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, PageTitle, Table } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function VehiculeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await prisma.vehicle.findUnique({ where: { id }, include: { customer: true, interventions: { orderBy: { receivedAt: "desc" } } } });
  if (!v) notFound();
  return (
    <>
      <PageTitle title={`${v.plateNumber} — ${v.brand} ${v.model}`} />
      <Card className="mb-6">
        <p>Propriétaire : <Link className="text-blue-800 underline" href={`/admin/clients/${v.customerId}`}>{v.customer.firstName} {v.customer.lastName}</Link></p>
        <p className="text-sm text-slate-500">{v.year} • {v.fuelType} • {v.engine} • {v.mileage} km • Châssis : {v.chassisNumber ?? "-"}</p>
      </Card>
      <Card title="Historique des interventions">
        <Table head={["Dossier", "Date", "Problème", "Statut", "Total"]} empty={v.interventions.length ? undefined : "Aucune intervention."}>
          {v.interventions.map((i) => <tr key={i.id}><td><Link className="text-blue-800 underline" href={`/admin/reparations/${i.id}`}>{i.reference}</Link></td><td>{formatDate(i.receivedAt)}</td><td>{i.problem}</td><td>{label(i.status)}</td><td>{formatXOF(i.totalAmount)}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
