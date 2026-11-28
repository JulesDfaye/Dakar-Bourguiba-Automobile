import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge, PageTitle, Table, Card, btn } from "@/components/ui";
import { formatXOF } from "@/lib/utils";

export default async function Produits({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const products = await prisma.product.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { reference: { contains: q, mode: "insensitive" } }] } : undefined,
    include: { category: true, brand: true }, orderBy: { createdAt: "desc" }, take: 200,
  });
  return (
    <>
      <PageTitle title="Produits"><Link href="/admin/produits/nouveau" className={btn}>Nouveau produit</Link></PageTitle>
      <Card>
        <form className="mb-4"><input name="q" defaultValue={q} placeholder="Rechercher..." className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm" /></form>
        <Table head={["Réf.", "Produit", "Catégorie", "Prix achat", "Prix vente", "Stock", "Réservé", "Statut"]} empty={products.length ? undefined : "Aucun produit."}>
          {products.map((p) => (
            <tr key={p.id}>
              <td><Link href={`/admin/produits/${p.id}`} className="text-blue-800 underline">{p.reference}</Link></td>
              <td>{p.name}</td><td>{p.category.name}</td><td>{formatXOF(p.purchasePrice)}</td><td>{formatXOF(p.salePrice)}</td>
              <td>{p.stock}</td><td>{p.reserved}</td><td><Badge>{p.status}</Badge></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
