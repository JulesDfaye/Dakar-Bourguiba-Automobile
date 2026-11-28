import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatXOF, formatDate, label } from "@/lib/utils";

export default async function CommandeDetail({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ tel?: string }> }) {
  const { reference } = await params;
  const { tel } = await searchParams;
  const order = await prisma.order.findUnique({ where: { reference: decodeURIComponent(reference) }, include: { customer: true, items: { include: { product: true } }, payments: true } });
  if (!order) notFound();

  const session = await auth();
  const user = session?.user?.id ? await prisma.user.findUnique({ where: { id: session.user.id } }) : null;
  const isStaff = session?.user?.role === "ADMINISTRATEUR" || session?.user?.role === "GESTIONNAIRE";
  const owner = user?.customerId === order.customerId;
  const phoneOk = !!tel && tel.trim() === order.customer.phone;
  if (!isStaff && !owner && !phoneOk) notFound();

  const pay = order.payments[0];
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Commande {order.reference}</h1>
      <p className="mt-2 text-slate-400">{formatDate(order.createdAt)} • Statut : <span className="font-semibold text-orange-400">{label(order.status)}</span></p>
      <div className="mt-6 divide-y divide-white/10 rounded-2xl bg-slate-900 p-4">
        {order.items.map((i) => (
          <div key={i.id} className="flex justify-between gap-3 py-2 text-sm"><span>{i.product.name} × {i.quantity}</span><span>{formatXOF(i.total)}</span></div>
        ))}
        {Number(order.deliveryFee) > 0 && <div className="flex justify-between py-2 text-sm"><span>Livraison</span><span>{formatXOF(order.deliveryFee)}</span></div>}
        <div className="flex justify-between pt-3 text-lg font-bold"><span>Total</span><span className="text-orange-400">{formatXOF(order.totalAmount)}</span></div>
      </div>
      {pay && (
        <p className="mt-4 text-sm text-slate-300">
          Paiement : {label(pay.method)} — <b>{label(pay.status)}</b>
          {pay.status === "EN_ATTENTE" && " (en attente de confirmation par notre équipe)"}
        </p>
      )}
      {order.deliveryMethod === "LIVRAISON" && <p className="mt-2 text-sm text-slate-300">Livraison : {order.shippingAddress}</p>}
    </main>
  );
}
