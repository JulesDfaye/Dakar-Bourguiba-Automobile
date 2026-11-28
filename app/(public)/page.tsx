import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { productInclude } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";

const services = [
  ["🔧", "Pièces détachées", "Pièces automobiles pour les principales marques et modèles."],
  ["🛠️", "Garage et réparation", "Diagnostic, moteur, freinage, suspension, électricité."],
  ["🚗", "Dépannage", "Assistance sur place avec suivi de la mission."],
  ["⚙️", "Entretien", "Vidange, entretien périodique, climatisation, pneumatiques."],
];

export default async function HomePage() {
  const [s, popular, promos] = await Promise.all([
    prisma.companySetting.findFirst(),
    prisma.product.findMany({ where: { status: "ACTIF", isFeatured: true }, include: productInclude, take: 8, orderBy: { createdAt: "desc" } }),
    prisma.product.findMany({ where: { status: "ACTIF", promotionRate: { gt: 0 } }, include: productInclude, take: 4, orderBy: { createdAt: "desc" } }),
  ]);
  const wa = `https://wa.me/${s?.whatsapp ?? "221773405757"}`;

  return (
    <main>
      <section
        className="bg-slate-900 bg-cover bg-center px-4 py-16 md:py-24"
        style={{ backgroundImage: "linear-gradient(rgba(2,6,23,.80),rgba(2,6,23,.80)), url(/images/banniere.jpg)" }}
      >
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 inline-block rounded-full bg-orange-500 px-4 py-1 text-sm font-semibold">Pièces • Garage • Dépannage</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">{s?.companyName ?? "Dakar Bourguiba Automobile"}</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">Votre partenaire automobile à Dakar : pièces détachées, entretien, réparation et dépannage.</p>
          <form action="/recherche" className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <input name="q" type="search" placeholder="Rechercher une pièce : plaquette, filtre, batterie..." className="w-full rounded-xl border border-white/15 bg-white/10 px-5 py-4 placeholder:text-slate-400 outline-none focus:border-orange-500" />
            <button className="rounded-xl bg-orange-500 px-6 py-4 font-semibold hover:bg-orange-600">Rechercher</button>
          </form>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/boutique" className="rounded-xl bg-orange-500 px-6 py-3 font-semibold hover:bg-orange-600">Commander</Link>
            <Link href="/depannage" className="rounded-xl border border-white/20 px-6 py-3 font-semibold hover:bg-white/10">Demander un dépannage</Link>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-green-500 px-6 py-3 font-semibold hover:bg-green-600">WhatsApp</a>
          </div>
          <p className="mt-6 text-sm text-slate-300">{s?.phone1} • {s?.phone2} • {s?.address}</p>
        </div>
      </section>

      <section id="services" className="bg-slate-900 px-4 py-14">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-3xl font-bold">Nos services</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(([icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-slate-800 p-6">
                <div className="text-3xl">{icon}</div>
                <h3 className="mt-3 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-slate-300">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-14">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-3xl font-bold">Produits populaires</h2>
          {popular.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-slate-900 p-8 text-slate-400">Aucun produit populaire pour le moment.</p>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{popular.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          )}
        </div>
      </section>

      <section className="bg-slate-900 px-4 py-14">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-3xl font-bold">Promotions</h2>
          {promos.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-slate-800 p-8 text-slate-400">Aucune promotion active.</p>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{promos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          )}
        </div>
      </section>
    </main>
  );
}
