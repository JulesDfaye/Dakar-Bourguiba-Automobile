import { prisma } from "@/lib/prisma";
import { Card, PageTitle, Table } from "@/components/ui";
import { formatXOF, label } from "@/lib/utils";

export default async function Statistiques({ searchParams }: { searchParams: Promise<{ jours?: string }> }) {
  const { jours } = await searchParams;
  const days = [7, 30, 90, 365].includes(Number(jours)) ? Number(jours) : 30;
  const since = new Date(Date.now() - days * 86400000);
  const [paid, byStatus, items, invoices] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amount: true }, _count: true, where: { status: "VALIDE", paidAt: { gte: since } } }),
    prisma.order.groupBy({ by: ["status"], _count: true, where: { createdAt: { gte: since } } }),
    prisma.orderItem.findMany({ where: { order: { status: "LIVREE", createdAt: { gte: since } } }, include: { product: true } }),
    prisma.invoice.aggregate({ _sum: { totalAmount: true, paidAmount: true }, where: { issueDate: { gte: since }, status: { not: "ANNULEE" } } }),
  ]);
  const revenue = items.reduce((s, i) => s + Number(i.total), 0);
  const cost = items.reduce((s, i) => s + Number(i.product.purchasePrice) * i.quantity, 0);
  return (
    <>
      <PageTitle title="Statistiques">
        <form className="flex gap-2"><select name="jours" defaultValue={days} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{[7, 30, 90, 365].map((d) => <option key={d} value={d}>{d} derniers jours</option>)}</select><button className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white">Filtrer</button></form>
      </PageTitle>
      <div className="grid gap-4 md:grid-cols-4">
        <Card><p className="text-sm text-slate-500">Encaissements ({paid._count})</p><p className="text-xl font-bold">{formatXOF(paid._sum.amount ?? 0)}</p></Card>
        <Card><p className="text-sm text-slate-500">Facturé (garage)</p><p className="text-xl font-bold">{formatXOF(invoices._sum.totalAmount ?? 0)}</p></Card>
        <Card><p className="text-sm text-slate-500">Ventes livrées</p><p className="text-xl font-bold">{formatXOF(revenue)}</p></Card>
        <Card><p className="text-sm text-slate-500">Marge estimée (ventes livrées)</p><p className="text-xl font-bold">{formatXOF(revenue - cost)}</p></Card>
      </div>
      <Card title="Commandes par statut" className="mt-6">
        <Table head={["Statut", "Nombre"]} empty={byStatus.length ? undefined : "Aucune donnée."}>{byStatus.map((s) => <tr key={s.status}><td>{label(s.status)}</td><td>{s._count}</td></tr>)}</Table>
      </Card>
      <p className="mt-4 text-xs text-slate-500">Marge estimée = prix de vente − prix d’achat actuel du produit. Graphiques interactifs : prévus en phase suivante.</p>
    </>
  );
}
