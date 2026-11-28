import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Coordonnées affichées en bas de toutes les pages publiques
const FOOTER = {
  name: "Dakar Bourguiba Automobile",
  phones: ["77 340 57 57", "77 316 78 78"],
  email: "Familly79@gmail.com",
};

const nav = [
  ["/boutique", "Boutique"],
  ["/recherche", "Recherche pièces"],
  ["/panier", "Panier"],
  ["/commandes", "Commandes"],
  ["/livraison", "Livraison"],
  ["/depannage", "Dépannage"],
  ["/contact", "Contact"],
];

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [session, s] = await Promise.all([auth(), prisma.companySetting.findFirst()]);
  const wa = `https://wa.me/${s?.whatsapp ?? "221773405757"}?text=${encodeURIComponent("Bonjour, je souhaite des informations.")}`;
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 font-bold">DB</span>
            <span className="hidden text-sm font-bold sm:block">{s?.companyName ?? "DAKAR BOURGUIBA AUTOMOBILE"}</span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-slate-300 lg:flex">
            {nav.map(([href, text]) => (
              <Link key={href} href={href} className="hover:text-orange-400">{text}</Link>
            ))}
          </nav>
          <Link href={session?.user ? "/espace" : "/connexion"} className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10">
            {session?.user ? "Mon espace" : "Connexion"}
          </Link>
        </div>
        <nav className="flex gap-4 overflow-x-auto border-t border-white/5 px-4 py-2 text-xs text-slate-300 lg:hidden">
          {nav.map(([href, text]) => (
            <Link key={href} href={href} className="whitespace-nowrap">{text}</Link>
          ))}
        </nav>
      </header>
      {children}
      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="fixed bottom-5 right-5 z-50 rounded-full bg-green-500 px-5 py-3 text-sm font-semibold shadow-lg hover:bg-green-600">
        WhatsApp
      </a>
      <footer className="border-t border-white/10 px-4 py-10 text-sm text-slate-400">
        <div className="mx-auto max-w-7xl space-y-1">
          <p className="font-semibold text-white">{FOOTER.name}</p>
          <p>
            Téléphone / WhatsApp :{" "}
            {FOOTER.phones.map((p, i) => (
              <span key={p}>
                {i > 0 && " ou "}
                <a href={`tel:+221${p.replace(/\s/g, "")}`} className="hover:text-orange-400">{p}</a>
              </span>
            ))}
          </p>
          <p>
            Email : <a href={`mailto:${FOOTER.email}`} className="hover:text-orange-400">{FOOTER.email}</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
