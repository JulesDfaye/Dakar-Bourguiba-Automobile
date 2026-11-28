import { requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export default async function AdminDashboardPage() {
  await requireAdmin();

  const [customers, products, orders, interventions, breakdowns, invoices] =
    await Promise.all([
      prisma.customer.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.intervention.count(),
      prisma.breakdown.count(),
      prisma.invoice.count(),
    ]);

  const cards = [
    { label: "Clients", value: customers },
    { label: "Produits", value: products },
    { label: "Commandes", value: orders },
    { label: "Interventions", value: interventions },
    { label: "Dépannages", value: breakdowns },
    { label: "Factures", value: invoices },
  ];

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-3xl font-bold text-slate-900">Tableau de bord</h1>
        <p className="mt-2 text-slate-600">Suivi global de l’activité Dakar Bourguiba Automobile.</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-slate-500">{card.label}</p>
              <p className="mt-2 text-3xl font-bold text-blue-900">{card.value}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
