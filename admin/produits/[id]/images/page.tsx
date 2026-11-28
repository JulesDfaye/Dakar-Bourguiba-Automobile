import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { deleteProductImage, setMainImage, uploadProductImage } from "@/app/admin/uploads/actions";
import { Alert, Card, PageTitle, btn, btnGhost } from "@/components/ui";

export default async function ProductImages({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const p = await prisma.product.findUnique({ where: { id }, include: { images: { orderBy: { isMain: "desc" } } } });
  if (!p) notFound();
  return (
    <>
      <PageTitle title={`Images — ${p.reference}`}><Link href={`/admin/produits/${p.id}`} className={btnGhost}>Retour au produit</Link></PageTitle>
      <Alert message={erreur} />
      <Card title="Ajouter une image">
        <form action={uploadProductImage} encType="multipart/form-data" className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="productId" value={p.id} />
          <input type="file" name="file" accept="image/png,image/jpeg,image/webp" required className="text-sm" />
          <button className={btn}>Téléverser</button>
          <span className="text-xs text-slate-500">PNG, JPEG ou WebP • 4 Mo max • une image à la fois</span>
        </form>
      </Card>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {p.images.map((i) => (
          <Card key={i.id}>
            <img src={i.url} alt="" className="h-40 w-full rounded-lg object-cover" />
            <p className="mt-2 text-xs text-slate-500">{i.isMain ? "Image principale" : "Galerie"}</p>
            <div className="mt-2 flex gap-2">
              {!i.isMain && <form action={setMainImage}><input type="hidden" name="productId" value={p.id} /><input type="hidden" name="imageId" value={i.id} /><button className={btnGhost}>Principale</button></form>}
              <form action={deleteProductImage}><input type="hidden" name="productId" value={p.id} /><input type="hidden" name="imageId" value={i.id} /><button className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700">Supprimer</button></form>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
