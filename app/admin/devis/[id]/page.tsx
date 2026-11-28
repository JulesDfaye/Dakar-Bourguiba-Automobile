import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { convertQuoteAction, invoiceFromQuoteAction, quoteStatusAction } from "@/app/admin/actions";
import { DocumentActions } from "@/components/document-actions";
import { Alert, Card, PageTitle, Table, btn, btnGhost } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function DevisDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const q = await prisma.quote.findUnique({ where: { id }, include: { customer: true, vehicle: true, items: true, invoices: true, intervention: true } });
  if (!q) notFound();
  const st = (status: string, text: string) => (
    <form action={quoteStatusAction}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="status" value={status} /><button className={btnGhost}>{text}</button></form>
  );
  return (
    <>
      <PageTitle title={`${q.type === "PROFORMA" ? "Pro-forma" : "Devis"} ${q.reference}`}>
        {q.status === "BROUILLON" && st("ENVOYE", "Marquer envoyé")}
        {(q.status === "BROUILLON" || q.status === "ENVOYE") && st("ACCEPTE", "Client a accepté")}
        {(q.status === "BROUILLON" || q.status === "ENVOYE") && st("REFUSE", "Refusé")}
        {q.status === "ACCEPTE" && q.vehicleId && (
          <form action={convertQuoteAction}><input type="hidden" name="id" value={q.id} /><button className={btn}>Transformer en réparation</button></form>
        )}
        {q.invoices.length === 0 && (q.type === "PROFORMA" || q.status === "ACCEPTE" || q.status === "CONVERTI") && (
          <form action={invoiceFromQuoteAction}><input type="hidden" name="id" value={q.id} /><button className={btnGhost}>Créer la facture définitive</button></form>
        )}
      </PageTitle>
      <Alert message={erreur} />
      <div className="mb-4"><DocumentActions kind="devis" id={q.id} reference={q.reference} phone={q.customer.whatsapp ?? q.customer.phone} email={q.customer.email} /></div>
      <Card>
        {q.type === "PROFORMA" && <p className="mb-3 rounded bg-yellow-50 px-3 py-2 text-sm text-yellow-800">Pro-forma : simple estimation, ni facture définitive ni preuve de paiement.</p>}
        <p>Client : {q.customer.firstName} {q.customer.lastName} • {q.vehicle?.plateNumber ?? "sans véhicule"} • Émis le {formatDate(q.issueDate)} • Valide jusqu’au {formatDate(q.validUntil)}</p>
        <p className="mb-4 text-sm text-slate-500">Statut : {label(q.status)} {q.intervention && <>• <Link className="text-blue-800 underline" href={`/admin/reparations/${q.intervention.id}`}>{q.intervention.reference}</Link></>}</p>
        <Table head={["Désignation", "Qté", "PU", "Total"]}>{q.items.map((i) => <tr key={i.id}><td>{i.designation}</td><td>{i.quantity}</td><td>{formatXOF(i.unitPrice)}</td><td>{formatXOF(i.total)}</td></tr>)}</Table>
        <div className="mt-4 space-y-1 text-right text-sm">
          <p>Sous-total : {formatXOF(q.subtotal)}</p><p>Remise : {formatXOF(q.discount)}</p><p>Taxe ({Number(q.taxRate)}%) : {formatXOF(q.taxAmount)}</p>
          <p className="text-lg font-bold">Total : {formatXOF(q.totalAmount)}</p>
        </div>
        {q.invoices.map((x) => <p key={x.id} className="text-sm">Facture : <Link className="text-blue-800 underline" href={`/admin/facturation/${x.id}`}>{x.reference}</Link></p>)}
      </Card>
    </>
  );
}
