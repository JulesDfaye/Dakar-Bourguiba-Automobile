import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type CatalogParams = { q?: string; categorie?: string; marque?: string; prixMin?: string; prixMax?: string; tri?: string };

export const productInclude = {
  category: true,
  brand: true,
  images: { orderBy: { isMain: "desc" as const } },
} satisfies Prisma.ProductInclude;

export async function searchProducts(sp: CatalogParams) {
  const where: Prisma.ProductWhereInput = { status: "ACTIF" };
  const q = sp.q?.trim();
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { reference: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { compatibilities: { some: { OR: [{ make: { contains: q, mode: "insensitive" } }, { model: { contains: q, mode: "insensitive" } }] } } },
    ];
  }
  if (sp.categorie) where.category = { slug: sp.categorie };
  if (sp.marque) where.brand = { slug: sp.marque };
  const min = Number(sp.prixMin);
  const max = Number(sp.prixMax);
  if ((sp.prixMin && !isNaN(min)) || (sp.prixMax && !isNaN(max))) {
    where.salePrice = {
      ...(sp.prixMin && !isNaN(min) ? { gte: min } : {}),
      ...(sp.prixMax && !isNaN(max) ? { lte: max } : {}),
    };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ createdAt: "desc" }];
  if (sp.tri === "prix-asc") orderBy = [{ salePrice: "asc" }];
  if (sp.tri === "prix-desc") orderBy = [{ salePrice: "desc" }];
  if (sp.tri === "nouveautes") orderBy = [{ isNew: "desc" }, { createdAt: "desc" }];

  const products = await prisma.product.findMany({ where, include: productInclude, orderBy, take: 200 });

  if (sp.tri === "popularite") {
    const sales = await prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true },
      where: { order: { status: { not: "ANNULEE" } } },
    });
    const map = new Map(sales.map((s) => [s.productId, s._sum.quantity ?? 0]));
    products.sort((a, b) => (map.get(b.id) ?? 0) - (map.get(a.id) ?? 0) || Number(b.isFeatured) - Number(a.isFeatured));
  }
  return products.slice(0, 60);
}
