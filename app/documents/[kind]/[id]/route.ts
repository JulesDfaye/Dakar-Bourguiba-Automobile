import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pdfResponse, renderDocument, type DocKind } from "@/lib/documents";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (kind !== "facture" && kind !== "devis") return new Response("Introuvable", { status: 404 });

  const session = await auth();
  if (!session?.user) return new Response("Non autorise", { status: 401 });

  const url = new URL(req.url);
  const doc = await renderDocument(kind as DocKind, id, { stamp: url.searchParams.get("cachet") !== "0", signature: url.searchParams.get("signature") !== "0" });
  if (!doc) return new Response("Introuvable", { status: 404 });

  const role = session.user.role;
  if (role === "CLIENT") {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user?.customerId || user.customerId !== doc.customerId || doc.draft) return new Response("Introuvable", { status: 404 });
  } else if (role !== "ADMINISTRATEUR" && role !== "GESTIONNAIRE") {
    return new Response("Interdit", { status: 403 });
  }
  return pdfResponse(doc.bytes, doc.filename, url.searchParams.get("download") === "1");
}
