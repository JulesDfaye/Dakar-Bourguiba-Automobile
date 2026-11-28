import { prisma } from "@/lib/prisma";
import { Card, PageTitle, Table } from "@/components/ui";
import { formatXOF } from "@/lib/utils";

export default async function Dashboard() {
  const now = new Date();
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const [caDay, caMonth, orders, pendingOrders, customers, interventions, breakdowns, repairs, unpaid, products, sold] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amount: true }, where: { status: "VALIDE", paidAt: { gte: day } } }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { status: "VALIDE", paidAt: { gte: month } } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "EN_ATTENTE" } }),
    prisma.customer.count(),
    prisma.intervention.count(),
    prisma.breakdown.count({ where: { status: { in: ["APPEL_RECU", "EN_COURS"] } } }),
    prisma.intervention.count({ where: { status: { in: ["EN_REPARATION", "ATTENTE_PIECES", "ATTENTE_DIAGNOSTIC"] } } }),
    prisma.invoice.findMany({ where: { status: { in: ["IMPAYEE", "PARTIELLEMENT_PAYEE"] } }, select: { totalAmount: true, paidAmount: true } }),
    prisma.product.findMany({ where: { status: "ACTIF" }, select: { id: true, name: true, reference: true, stock: true, reserved: true, minStock: true, purchasePrice: true, salePrice: true } }),
    prisma.orderItem.groupBy({ by: ["productId"], _sum: { quantity: true }, where: { order: { status: { not: "ANNULEE" } } }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
  ]);
  const unpaidTotal = unpaid.reduce((s, i) => s + Number(i.totalAmount) - Number(i.paidAmount), 0);
  const alerts = products.filter((p) => p.stock - p.reserved <= p.minStock);
  const topNames = await prisma.product.findMany({ where: { id: { in: sold.map((s) => s.productId) } }, select: { id: true, name: true, purchasePrice: true, salePrice: true } });
  const potentialMargin = products.reduce((s, p) => s + (Number(p.salePrice) - Number(p.purchasePrice)) * p.stock, 0);

  const cards: [string, string | number][] = [
    ["Encaissé aujourd’hui", formatXOF(caDay._sum.amount ?? 0)], ["Encaissé ce mois", formatXOF(caMonth._sum.amount ?? 0)],
    ["Commandes", orders], ["Commandes en attente", pendingOrders], ["Clients", customers], ["Interventions", interventions],
    ["Dépannages en cours", breakdowns], ["Réparations en cours", repairs],
    ["Factures impayées", `${unpaid.length} (${formatXOF(unpaidTotal)})`], ["Produits en alerte / rupture", alerts.length],
    ["Marge potentielle du stock", formatXOF(potentialMargin)],
  ];
  return (
    <>
      <PageTitle title="Tableau de bord" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([l, v]) => (
          <Card key={l}><p className="text-sm text-slate-500">{l}</p><p className="mt-1 text-xl font-bold text-blue-950">{v}</p></Card>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Alertes de stock">
          <Table head={["Réf.", "Produit", "Disponible", "Seuil"]} empty={alerts.length ? undefined : "Aucune alerte."}>
            {alerts.slice(0, 15).map((p) => <tr key={p.id}><td>{p.reference}</td><td>{p.name}</td><td>{p.stock - p.reserved}</td><td>{p.minStock}</td></tr>)}
          </Table>
        </Card>
        <Card title="Produits les plus vendus">
          <Table head={["Produit", "Quantité", "Marge unitaire"]} empty={sold.length ? undefined : "Aucune vente."}>
            {sold.map((s) => {
              const p = topNames.find((t) => t.id === s.productId);
              return <tr key={s.productId}><td>{p?.name}</td><td>{s._sum.quantity}</td><td>{formatXOF(Number(p?.salePrice ?? 0) - Number(p?.purchasePrice ?? 0))}</td></tr>;
            })}
          </Table>
        </Card>
      </div>
    </>
  );
}
