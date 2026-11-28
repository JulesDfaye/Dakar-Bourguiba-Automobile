import { auth } from "@/lib/auth";
import { pdfResponse, renderSample } from "@/lib/documents";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMINISTRATEUR") return new Response("Interdit", { status: 403 });
  const url = new URL(req.url);
  const bytes = await renderSample({ stamp: url.searchParams.get("cachet") !== "0", signature: url.searchParams.get("signature") !== "0" });
  return pdfResponse(bytes, "apercu.pdf", false);
}
