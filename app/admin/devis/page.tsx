import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge, Card, PageTitle, Table, btn } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

export default async function Devis() {
  const list = await prisma.quote.findMany({ include: { customer: true }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Devis et pro-forma"><Link href="/admin/devis/nouveau" className={btn}>Nouveau document</Link></PageTitle>
      <Card>
        <Table head={["N°", "Type", "Date", "Client", "Statut", "Total"]} empty={list.length ? undefined : "Aucun document."}>
          {list.map((q) => <tr key={q.id}><td><Link className="text-blue-800 underline" href={`/admin/devis/${q.id}`}>{q.reference}</Link></td><td><Badge>{q.type}</Badge></td><td>{formatDate(q.issueDate)}</td><td>{q.customer.firstName} {q.customer.lastName}</td><td>{label(q.status)}</td><td>{formatXOF(q.totalAmount)}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
