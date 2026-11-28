import { requestBreakdown } from "@/app/actions/shop";

const c = "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500";

export default async function Depannage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Demande de dépannage</h1>
      <p className="mt-2 text-slate-400">Décrivez votre panne et indiquez où se trouve le véhicule. Nous vous rappelons rapidement.</p>
      {erreur && <p className="mt-4 rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">{erreur}</p>}
      <form action={requestBreakdown} className="mt-6 space-y-3">
        <input name="name" required placeholder="Nom complet" className={c} />
        <input name="phone" required placeholder="Téléphone" className={c} />
        <input name="vehicleType" required placeholder="Type de véhicule (ex. Toyota Corolla)" className={c} />
        <input name="plateNumber" placeholder="Immatriculation" className={c} />
        <input name="location" required placeholder="Localisation du véhicule" className={c} />
        <input name="problem" required placeholder="Nature de la panne" className={c} />
        <textarea name="description" rows={3} placeholder="Description du problème" className={c} />
        <button className="w-full rounded-xl bg-orange-500 px-6 py-3 font-semibold hover:bg-orange-600">Envoyer la demande</button>
      </form>
    </main>
  );
}
