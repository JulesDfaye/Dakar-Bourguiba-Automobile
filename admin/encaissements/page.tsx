import { prisma } from "@/lib/prisma";
import { validatePaymentAction } from "@/app/admin/actions";
import { Alert, Card, PageTitle, Table, btn } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function Encaissements({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const [pending, recent, unpaid] = await Promise.all([
    prisma.payment.findMany({ where: { status: "EN_ATTENTE", orderId: { not: null } }, include: { order: { include: { customer: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.payment.findMany({ where: { status: "VALIDE" }, orderBy: { paidAt: "desc" }, take: 50 }),
    prisma.invoice.findMany({ where: { status: { in: ["IMPAYEE", "PARTIELLEMENT_PAYEE"] } }, include: { customer: true }, orderBy: { issueDate: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="Encaissements" />
      <Alert message={erreur} />
      <div className="space-y-6">
        <Card title="Paiements de commandes à valider">
          <p className="mb-3 text-xs text-slate-500">Validez uniquement après avoir vérifié la réception réelle des fonds (relevé Wave / Orange Money, virement, caisse).</p>
          <Table head={["Reçu", "Commande", "Client", "Mode", "Montant", ""]} empty={pending.length ? undefined : "Aucun paiement en attente."}>
            {pending.map((p) => (
              <tr key={p.id}><td>{p.reference}</td><td>{p.order?.reference}</td><td>{p.order?.customer.firstName} {p.order?.customer.lastName}</td><td>{label(p.method)}</td><td>{formatXOF(p.amount)}</td>
                <td><form action={validatePaymentAction}><input type="hidden" name="paymentId" value={p.id} /><button className={btn}>Valider</button></form></td></tr>
            ))}
          </Table>
        </Card>
        <Card title="Factures impayées">
          <Table head={["Facture", "Client", "Date", "Reste"]} empty={unpaid.length ? undefined : "Aucune facture impayée."}>
            {unpaid.map((i) => <tr key={i.id}><td><a className="text-blue-800 underline" href={`/admin/facturation/${i.id}`}>{i.reference}</a></td><td>{i.customer.firstName} {i.customer.lastName}</td><td>{formatDate(i.issueDate)}</td><td>{formatXOF(Number(i.totalAmount) - Number(i.paidAmount))}</td></tr>)}
          </Table>
        </Card>
        <Card title="Derniers encaissements">
          <Table head={["Reçu", "Date", "Mode", "Montant"]}>{recent.map((p) => <tr key={p.id}><td>{p.reference}</td><td>{formatDate(p.paidAt)}</td><td>{label(p.method)}</td><td>{formatXOF(p.amount)}</td></tr>)}</Table>
        </Card>
      </div>
    </>
  );
}
