import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { invoicePaymentAction } from "@/app/admin/actions";
import { DocumentActions } from "@/components/document-actions";
import { Alert, Card, Field, PageTitle, Table, btn, input } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function FactureDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const inv = await prisma.invoice.findUnique({ where: { id }, include: { customer: true, items: true, payments: { orderBy: { createdAt: "desc" } } } });
  if (!inv) notFound();
  const due = Number(inv.totalAmount) - Number(inv.paidAmount);
  return (
    <>
      <PageTitle title={`Facture ${inv.reference}`} />
      <Alert message={erreur} />
      <div className="mb-4"><DocumentActions kind="facture" id={inv.id} reference={inv.reference} phone={inv.customer.whatsapp ?? inv.customer.phone} email={inv.customer.email} /></div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <p>{inv.customer.firstName} {inv.customer.lastName} • {formatDate(inv.issueDate)} • <b>{label(inv.status)}</b></p>
          <Table head={["Désignation", "Qté", "PU", "Total"]}>{inv.items.map((i) => <tr key={i.id}><td>{i.designation}</td><td>{i.quantity}</td><td>{formatXOF(i.unitPrice)}</td><td>{formatXOF(i.total)}</td></tr>)}</Table>
          <div className="mt-4 space-y-1 text-right text-sm">
            <p>Sous-total : {formatXOF(inv.subtotal)}</p><p>Taxe ({Number(inv.taxRate)}%) : {formatXOF(inv.taxAmount)}</p>
            <p className="text-lg font-bold">Total TTC : {formatXOF(inv.totalAmount)}</p><p>Payé : {formatXOF(inv.paidAmount)}</p><p className="font-bold text-orange-600">Reste à payer : {formatXOF(due)}</p>
          </div>
        </Card>
        <div className="space-y-6">
          {due > 0 && inv.status !== "ANNULEE" && (
            <Card title="Encaisser un règlement">
              <form action={invoicePaymentAction} className="space-y-3">
                <input type="hidden" name="id" value={inv.id} />
                <Field label="Montant (FCFA)"><input name="amount" type="number" min="1" max={due} defaultValue={due} required className={input} /></Field>
                <Field label="Mode"><select name="method" className={input}><option value="ESPECES">Espèces</option><option value="WAVE">Wave</option><option value="ORANGE_MONEY">Orange Money</option><option value="VIREMENT_BANCAIRE">Virement bancaire</option></select></Field>
                <Field label="N° de transaction"><input name="transactionId" className={input} /></Field>
                <button className={btn}>Enregistrer</button>
              </form>
            </Card>
          )}
          <Card title="Règlements"><Table head={["Reçu", "Mode", "Montant"]} empty={inv.payments.length ? undefined : "Aucun règlement."}>{inv.payments.map((p) => <tr key={p.id}><td>{p.reference}</td><td>{label(p.method)}</td><td>{formatXOF(p.amount)}</td></tr>)}</Table></Card>
        </div>
      </div>
    </>
  );
}
