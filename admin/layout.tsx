import Link from "next/link";
import { requireStaff } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const links = [
  ["/admin/tableau-de-bord", "Tableau de bord"],
  ["/admin/produits", "Produits"],
  ["/admin/stocks", "Stocks"],
  ["/admin/commandes", "Commandes"],
  ["/admin/clients", "Clients"],
  ["/admin/vehicules", "Véhicules"],
  ["/admin/reparations", "Réparations"],
  ["/admin/depannage", "Dépannage"],
  ["/admin/devis", "Devis et pro-forma"],
  ["/admin/facturation", "Facturation"],
  ["/admin/documents", "Documents PDF"],
  ["/admin/encaissements", "Encaissements"],
  ["/admin/fournisseurs", "Fournisseurs et achats"],
  ["/admin/statistiques", "Statistiques"],
];
const adminLinks = [
  ["/admin/utilisateurs", "Utilisateurs"],
  ["/admin/parametres", "Paramètres"],
  ["/admin/parametres/documents", "Logo, cachet, signature"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStaff();
  const isAdmin = session.user.role === "ADMINISTRATEUR";
  const all = isAdmin ? [...links, ...adminLinks] : links;
  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      <aside className="bg-blue-950 p-4 text-white md:min-h-screen md:w-64">
        <Link href="/" className="mb-4 block text-lg font-bold">DB <span className="text-orange-400">Automobile</span></Link>
        <nav className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
          {all.map(([href, text]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-white/10">{text}</Link>
          ))}
        </nav>
        <p className="mt-6 hidden text-xs text-slate-400 md:block">{session.user.name} • {session.user.role}</p>
        <Link href="/api/auth/signout" className="mt-2 hidden text-xs text-orange-300 md:block">Déconnexion</Link>
      </aside>
      <main className="flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
