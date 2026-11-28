import { prisma } from "@/lib/prisma";
import { DocumentActions } from "@/components/document-actions";
import { Card, PageTitle } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function Documents() {
  const [invoices, quotes] = await Promise.all([
    prisma.invoice.findMany({ include: { customer: true }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.quote.findMany({ include: { customer: true }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return (
    <>
      <PageTitle title="Documents PDF" />
      <div className="space-y-6">
        <Card title="Factures">
          {invoices.length === 0 && <p className="text-sm text-slate-500">Aucune facture.</p>}
          {invoices.map((i) => (
            <div key={i.id} className="flex flex-col gap-2 border-b py-3 lg:flex-row lg:items-center lg:justify-between">
              <p className="text-sm"><b>{i.reference}</b> • {i.customer.firstName} {i.customer.lastName} • {formatDate(i.issueDate)} • {formatXOF(i.totalAmount)} • {label(i.status)}</p>
              <DocumentActions kind="facture" id={i.id} reference={i.reference} phone={i.customer.whatsapp ?? i.customer.phone} email={i.customer.email} />
            </div>
          ))}
        </Card>
        <Card title="Devis et pro-forma">
          {quotes.length === 0 && <p className="text-sm text-slate-500">Aucun document.</p>}
          {quotes.map((q) => (
            <div key={q.id} className="flex flex-col gap-2 border-b py-3 lg:flex-row lg:items-center lg:justify-between">
              <p className="text-sm"><b>{q.reference}</b> ({q.type}) • {q.customer.firstName} {q.customer.lastName} • {formatXOF(q.totalAmount)} • {label(q.status)}</p>
              <DocumentActions kind="devis" id={q.id} reference={q.reference} phone={q.customer.whatsapp ?? q.customer.phone} email={q.customer.email} />
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
