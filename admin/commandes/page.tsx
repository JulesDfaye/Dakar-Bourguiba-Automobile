import { prisma } from "@/lib/prisma";
import { orderStatusAction } from "@/app/admin/actions";
import { Alert, Card, PageTitle, Table, btn, input } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

const statuses = ["EN_ATTENTE", "CONFIRMEE", "EN_PREPARATION", "EXPEDIEE", "LIVREE", "ANNULEE"];

export default async function Commandes({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const orders = await prisma.order.findMany({ include: { customer: true, payments: true }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Commandes et ventes" />
      <Alert message={erreur} />
      <Card>
        <p className="mb-3 text-xs text-slate-500">Annuler libère le stock réservé. « Livrée » déduit le stock réel. Ces deux états sont définitifs.</p>
        <Table head={["N°", "Date", "Client", "Total", "Paiement", "Statut", "Changer"]} empty={orders.length ? undefined : "Aucune commande."}>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>{o.reference}</td><td>{formatDate(o.createdAt)}</td><td>{o.customer.firstName} {o.customer.lastName}<br /><span className="text-xs text-slate-500">{o.customer.phone}</span></td>
              <td>{formatXOF(o.totalAmount)}</td><td>{o.payments[0] ? `${label(o.payments[0].method)} — ${label(o.payments[0].status)}` : "-"}</td><td>{label(o.status)}</td>
              <td>
                {o.status === "LIVREE" || o.status === "ANNULEE" ? "—" : (
                  <form action={orderStatusAction} className="flex gap-1">
                    <input type="hidden" name="orderId" value={o.id} />
                    <select name="status" defaultValue={o.status} className={input}>{statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
                    <button className={btn}>OK</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
