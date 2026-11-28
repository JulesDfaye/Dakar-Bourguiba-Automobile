import { pdfResponse, renderDocument, type DocKind } from "@/lib/documents";
import { verifyDoc } from "@/lib/doc-token";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Lien signe partage au client (WhatsApp / email), valable 30 jours. */
export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const url = new URL(req.url);
  if ((kind !== "facture" && kind !== "devis") || !verifyDoc(kind, id, url.searchParams.get("t"))) return new Response("Lien invalide ou expire", { status: 403 });
  const doc = await renderDocument(kind as DocKind, id);
  if (!doc || doc.draft) return new Response("Introuvable", { status: 404 });
  return pdfResponse(doc.bytes, doc.filename, url.searchParams.get("download") === "1");
}
