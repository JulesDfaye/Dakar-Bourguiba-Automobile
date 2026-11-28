import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, PageTitle, Table } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function Facturation() {
  const list = await prisma.invoice.findMany({ include: { customer: true }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Facturation" />
      <p className="mb-4 text-sm text-slate-500">Les factures se créent depuis un dossier de réparation ou un devis/pro-forma.</p>
      <Card>
        <Table head={["N°", "Date", "Client", "Total", "Payé", "Reste", "Statut"]} empty={list.length ? undefined : "Aucune facture."}>
          {list.map((i) => <tr key={i.id}><td><Link className="text-blue-800 underline" href={`/admin/facturation/${i.id}`}>{i.reference}</Link></td><td>{formatDate(i.issueDate)}</td><td>{i.customer.firstName} {i.customer.lastName}</td><td>{formatXOF(i.totalAmount)}</td><td>{formatXOF(i.paidAmount)}</td><td>{formatXOF(Number(i.totalAmount) - Number(i.paidAmount))}</td><td>{label(i.status)}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
