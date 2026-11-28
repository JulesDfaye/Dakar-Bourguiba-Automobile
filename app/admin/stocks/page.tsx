import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { stockAdjustAction, stockEntryAction } from "@/app/admin/actions";
import { Alert, Card, PageTitle, Table, btn, btnGhost, input } from "@/components/ui";

export default async function Stocks({ searchParams }: { searchParams: Promise<{ erreur?: string; q?: string }> }) {
  const { erreur, q } = await searchParams;
  const products = await prisma.product.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { reference: { contains: q, mode: "insensitive" } }] } : undefined,
    orderBy: { name: "asc" }, take: 200,
  });
  return (
    <>
      <PageTitle title="Stocks et inventaire"><Link href="/admin/stocks/mouvements" className={btnGhost}>Historique des mouvements</Link></PageTitle>
      <Alert message={erreur} />
      <Card>
        <form className="mb-4"><input name="q" defaultValue={q} placeholder="Rechercher un produit..." className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm" /></form>
        <Table head={["Réf.", "Produit", "Physique", "Réservé", "Disponible", "Seuil", "Entrée", "Inventaire (stock réel)"]}>
          {products.map((p) => {
            const av = p.stock - p.reserved;
            return (
              <tr key={p.id} className={av <= p.minStock ? "bg-red-50" : ""}>
                <td>{p.reference}</td><td>{p.name}</td><td>{p.stock}</td><td>{p.reserved}</td><td className="font-semibold">{av}</td><td>{p.minStock}</td>
                <td>
                  <form action={stockEntryAction} className="flex gap-1"><input type="hidden" name="productId" value={p.id} /><input name="quantity" type="number" min="1" required className={`${input} w-20`} /><button className={btn}>+</button></form>
                </td>
                <td>
                  <form action={stockAdjustAction} className="flex gap-1"><input type="hidden" name="productId" value={p.id} /><input name="quantity" type="number" min="0" required className={`${input} w-20`} /><button className={btnGhost}>Fixer</button></form>
                </td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </>
  );
}
