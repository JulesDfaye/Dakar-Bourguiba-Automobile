import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="bg-gradient-to-br from-blue-950 via-slate-900 to-slate-950 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="mb-4 inline-block rounded-full bg-orange-500 px-4 py-1 text-sm font-semibold">
            Dakar Bourguiba Automobile
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Pièces automobiles, garage, entretien et dépannage à Dakar
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-300">
            Boutique de pièces détachées, gestion du garage, interventions mécaniques,
            dépannage, devis, factures et suivi des stocks dans une plateforme unique.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/boutique" className="rounded-xl bg-orange-500 px-6 py-3 font-semibold hover:bg-orange-600">
              Accéder à la boutique
            </Link>
            <a href="https://wa.me/221773405757" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/20 px-6 py-3 font-semibold hover:bg-white/10">
              Contacter par WhatsApp
            </a>
          </div>
        </div>
      </section>
      <footer className="border-t border-white/10 bg-slate-950 px-6 py-10 text-sm text-slate-400">
        <div className="mx-auto max-w-6xl">
          <p className="font-semibold text-white">DAKAR BOURGUIBA AUTOMOBILE</p>
          <p className="mt-2">Dakar, Sénégal</p>
          <p>Téléphone : 77 340 57 57 — WhatsApp : 77 316 78 78</p>
          <p>Email : madjiguenesarr18@yahoo.fr</p>
          <p className="mt-4">NINEA : 0011656242</p>
        </div>
      </footer>
    </main>
  );
}
