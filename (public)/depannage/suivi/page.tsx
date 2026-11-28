import { prisma } from "@/lib/prisma";
import { formatDate, label } from "@/lib/utils";

export default async function Suivi({ searchParams }: { searchParams: Promise<{ ref?: string; tel?: string }> }) {
  const { ref, tel } = await searchParams;
  const b = ref && tel ? await prisma.breakdown.findUnique({ where: { reference: ref.trim() }, include: { customer: true } }) : null;
  const ok = b && b.customer.phone === tel!.trim();
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-3xl font-bold">Suivi de dépannage</h1>
      {ok ? (
        <div className="mt-6 space-y-2 rounded-2xl bg-slate-900 p-6">
          <p>Dossier <b>{b.reference}</b> — appel du {formatDate(b.callAt)}</p>
          <p>Statut : <b className="text-orange-400">{label(b.status)}</b></p>
          <p>Lieu : {b.location}</p>
          <p>Panne : {b.problem}</p>
        </div>
      ) : (
        <form className="mt-6 space-y-3 rounded-2xl bg-slate-900 p-6">
          {ref && <p className="text-sm text-red-400">Dossier introuvable.</p>}
          <input name="ref" required defaultValue={ref} placeholder="Numéro de dossier (DEP-2026-00001)" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3" />
          <input name="tel" required defaultValue={tel} placeholder="Téléphone" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3" />
          <button className="w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold">Suivre</button>
        </form>
      )}
    </main>
  );
}
