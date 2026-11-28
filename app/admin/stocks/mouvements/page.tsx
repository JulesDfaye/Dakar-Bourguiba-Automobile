import { prisma } from "@/lib/prisma";
import { Card, PageTitle, Table } from "@/components/ui";
import { formatDate, label } from "@/lib/utils";

export default async function Mouvements() {
  const m = await prisma.stockMovement.findMany({ include: { product: true, user: true }, orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <>
      <PageTitle title="Mouvements de stock" />
      <Card>
        <Table head={["Date", "Produit", "Type", "Quantité", "Note", "Par"]} empty={m.length ? undefined : "Aucun mouvement."}>
          {m.map((x) => <tr key={x.id}><td>{formatDate(x.createdAt)}</td><td>{x.product.reference} — {x.product.name}</td><td>{label(x.type)}</td><td>{x.quantity}</td><td>{x.note}</td><td>{x.user?.name}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}
