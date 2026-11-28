import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, PageTitle, Table } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.customer.findUnique({
    where: { id },
    include: {
      vehicles: true, orders: { orderBy: { createdAt: "desc" }, take: 30 }, interventions: { include: { vehicle: true }, orderBy: { createdAt: "desc" }, take: 30 },
      invoices: { orderBy: { createdAt: "desc" }, take: 30 }, breakdowns: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });
  if (!c) notFound();
  return (
    <>
      <PageTitle title={`${c.firstName} ${c.lastName}`} />
      <Card className="mb-6">
        <p>Téléphone : {c.phone} {c.whatsapp && `• WhatsApp : ${c.whatsapp}`} {c.email && `• ${c.email}`}</p>
        <p className="text-sm text-slate-500">{c.address} • {c.type} • Inscrit le {formatDate(c.createdAt)}</p>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Véhicules"><Table head={["Immat.", "Véhicule", "Km"]}>{c.vehicles.map((v) => <tr key={v.id}><td><Link className="text-blue-800 underline" href={`/admin/vehicules/${v.id}`}>{v.plateNumber}</Link></td><td>{v.brand} {v.model} {v.year}</td><td>{v.mileage}</td></tr>)}</Table></Card>
        <Card title="Historique des achats"><Table head={["N°", "Date", "Statut", "Total"]}>{c.orders.map((o) => <tr key={o.id}><td>{o.reference}</td><td>{formatDate(o.createdAt)}</td><td>{label(o.status)}</td><td>{formatXOF(o.totalAmount)}</td></tr>)}</Table></Card>
        <Card title="Historique des interventions"><Table head={["Dossier", "Véhicule", "Statut", "Total"]}>{c.interventions.map((i) => <tr key={i.id}><td><Link className="text-blue-800 underline" href={`/admin/reparations/${i.id}`}>{i.reference}</Link></td><td>{i.vehicle.plateNumber}</td><td>{label(i.status)}</td><td>{formatXOF(i.totalAmount)}</td></tr>)}</Table></Card>
        <Card title="Historique des factures"><Table head={["N°", "Date", "Statut", "Reste"]}>{c.invoices.map((i) => <tr key={i.id}><td><Link className="text-blue-800 underline" href={`/admin/facturation/${i.id}`}>{i.reference}</Link></td><td>{formatDate(i.issueDate)}</td><td>{label(i.status)}</td><td>{formatXOF(Number(i.totalAmount) - Number(i.paidAmount))}</td></tr>)}</Table></Card>
        <Card title="Dépannages"><Table head={["Dossier", "Date", "Statut"]}>{c.breakdowns.map((b) => <tr key={b.id}><td>{b.reference}</td><td>{formatDate(b.callAt)}</td><td>{label(b.status)}</td></tr>)}</Table></Card>
      </div>
    </>
  );
}
