import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatXOF, formatDate, label } from "@/lib/utils";

export default async function Commandes({ searchParams }: { searchParams: Promise<{ ref?: string; tel?: string }> }) {
  const { ref, tel } = await searchParams;
  if (ref && tel) redirect(`/commandes/${encodeURIComponent(ref.trim())}?tel=${encodeURIComponent(tel.trim())}`);
  const session = await auth();
  const user = session?.user?.id ? await prisma.user.findUnique({ where: { id: session.user.id } }) : null;
  const orders = user?.customerId ? await prisma.order.findMany({ where: { customerId: user.customerId }, orderBy: { createdAt: "desc" } }) : [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Suivi des commandes</h1>
      {user ? (
        <div className="mt-6 space-y-3">
          {orders.length === 0 && <p className="text-slate-400">Aucune commande.</p>}
          {orders.map((o) => (
            <Link key={o.id} href={`/commandes/${o.reference}`} className="flex flex-wrap justify-between gap-2 rounded-2xl bg-slate-900 p-4 hover:ring-1 hover:ring-orange-500">
              <span className="font-semibold">{o.reference}</span><span>{formatDate(o.createdAt)}</span>
              <span>{label(o.status)}</span><span className="font-bold text-orange-400">{formatXOF(o.totalAmount)}</span>
            </Link>
          ))}
        </div>
      ) : (
        <form className="mt-6 max-w-md space-y-3 rounded-2xl bg-slate-900 p-6">
          <p className="text-sm text-slate-400">Retrouvez votre commande avec son numéro et votre téléphone, ou <Link href="/connexion" className="text-orange-400">connectez-vous</Link>.</p>
          <input name="ref" required placeholder="Numéro de commande (CMD-2026-00001)" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3" />
          <input name="tel" required placeholder="Téléphone utilisé" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3" />
          <button className="w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold">Suivre</button>
        </form>
      )}
    </main>
  );
}
