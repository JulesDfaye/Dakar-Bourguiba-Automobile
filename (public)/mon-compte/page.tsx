import { requireClient } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { formatXOF, formatDate, label } from "@/lib/utils";
import Link from "next/link";

export default async function MonCompte() {
  const session = await requireClient();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { customer: true } });
  const cid = user?.customerId;
  const [orders, interventions, invoices, breakdowns] = cid
    ? await Promise.all([
        prisma.order.findMany({ where: { customerId: cid }, orderBy: { createdAt: "desc" }, take: 20 }),
        prisma.intervention.findMany({ where: { customerId: cid }, include: { vehicle: true }, orderBy: { createdAt: "desc" }, take: 20 }),
        prisma.invoice.findMany({ where: { customerId: cid }, orderBy: { createdAt: "desc" }, take: 20 }),
        prisma.breakdown.findMany({ where: { customerId: cid }, orderBy: { createdAt: "desc" }, take: 10 }),
      ])
    : [[], [], [], []];
  const box = "rounded-2xl bg-slate-900 p-5";
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <h1 className="text-3xl font-bold">Bonjour {user?.name}</h1>
      <section className={box}><h2 className="mb-3 font-semibold">Mes commandes</h2>
        {orders.length === 0 && <p className="text-sm text-slate-400">Aucune commande.</p>}
        {orders.map((o) => <Link key={o.id} href={`/commandes/${o.reference}`} className="flex justify-between py-1 text-sm hover:text-orange-400"><span>{o.reference} • {formatDate(o.createdAt)}</span><span>{label(o.status)} • {formatXOF(o.totalAmount)}</span></Link>)}
      </section>
      <section className={box}><h2 className="mb-3 font-semibold">Mes interventions</h2>
        {interventions.length === 0 && <p className="text-sm text-slate-400">Aucune intervention.</p>}
        {interventions.map((i) => <p key={i.id} className="flex justify-between py-1 text-sm"><span>{i.reference} • {i.vehicle.plateNumber}</span><span>{label(i.status)}</span></p>)}
      </section>
      <section className={box}><h2 className="mb-3 font-semibold">Mes factures</h2>
        {invoices.length === 0 && <p className="text-sm text-slate-400">Aucune facture.</p>}
        {invoices.map((i) => (
          <p key={i.id} className="flex flex-wrap justify-between gap-2 py-1 text-sm">
            <span>{i.reference} • {formatDate(i.issueDate)}</span>
            <span>{label(i.status)} • reste {formatXOF(Number(i.totalAmount) - Number(i.paidAmount))} • <a className="text-orange-400 underline" href={`/documents/facture/${i.id}?download=1`}>PDF</a></span>
          </p>
        ))}
      </section>
      <section className={box}><h2 className="mb-3 font-semibold">Mes dépannages</h2>
        {breakdowns.length === 0 && <p className="text-sm text-slate-400">Aucune demande.</p>}
        {breakdowns.map((b) => <p key={b.id} className="flex justify-between py-1 text-sm"><span>{b.reference} • {b.location}</span><span>{label(b.status)}</span></p>)}
      </section>
    </main>
  );
}
