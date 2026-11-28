"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { placeOrder } from "@/app/actions/shop";

type Item = { id: string; name: string; quantity: number; total: number };
type Props = { items: Item[]; subtotal: number; taxRate: number; deliveryFee: number; defaults: { name: string; phone: string }; error?: string; zones?: string | null };

const fmt = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " FCFA";

const PAYMENTS: Record<string, { label: string; help: string }> = {
  PAIEMENT_LIVRAISON: { label: "Paiement à la livraison", help: "Vous payez au livreur à la réception." },
  ESPECES: { label: "Espèces en boutique", help: "Vous payez au garage lors du retrait." },
  WAVE: { label: "Wave", help: "Validation manuelle : la commande reste en attente tant que notre équipe n’a pas confirmé la réception du paiement." },
  ORANGE_MONEY: { label: "Orange Money", help: "Validation manuelle : la commande reste en attente tant que notre équipe n’a pas confirmé la réception du paiement." },
  VIREMENT_BANCAIRE: { label: "Virement bancaire", help: "Nos coordonnées bancaires vous sont communiquées après confirmation de la commande." },
};
const BY_DELIVERY = {
  RETRAIT_GARAGE: ["ESPECES", "WAVE", "ORANGE_MONEY", "VIREMENT_BANCAIRE"],
  LIVRAISON: ["PAIEMENT_LIVRAISON", "WAVE", "ORANGE_MONEY", "VIREMENT_BANCAIRE"],
} as const;

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="w-full rounded-xl bg-orange-500 px-6 py-3 font-semibold hover:bg-orange-600 disabled:opacity-50">
      {pending ? "Validation en cours..." : "Confirmer la commande"}
    </button>
  );
}

const field = "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 outline-none focus:border-orange-500";

export function CheckoutForm({ items, subtotal, taxRate, deliveryFee, defaults, error, zones }: Props) {
  const [delivery, setDelivery] = useState<"RETRAIT_GARAGE" | "LIVRAISON">("RETRAIT_GARAGE");
  const [pay, setPay] = useState("ESPECES");
  const allowed = BY_DELIVERY[delivery] as readonly string[];
  const payment = allowed.includes(pay) ? pay : allowed[0];
  const fee = delivery === "LIVRAISON" ? deliveryFee : 0;
  const tax = Math.round((subtotal * taxRate) / 100);
  const total = subtotal + tax + fee;

  return (
    <form action={placeOrder} className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <h1 className="text-3xl font-bold">Valider ma commande</h1>
        {error && <p className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</p>}

        <section className="space-y-3">
          <h2 className="font-semibold">1. Vos coordonnées</h2>
          <input name="name" required minLength={2} placeholder="Nom complet" defaultValue={defaults.name} className={field} />
          <input name="phone" required minLength={9} inputMode="tel" placeholder="Téléphone / WhatsApp" defaultValue={defaults.phone} className={field} />
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">2. Livraison ou retrait</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {([["RETRAIT_GARAGE", "Retrait au garage", "Gratuit"], ["LIVRAISON", "Livraison", fmt(deliveryFee)]] as const).map(([v, t, p]) => (
              <label key={v} className={`cursor-pointer rounded-xl border p-4 ${delivery === v ? "border-orange-500 bg-orange-500/10" : "border-white/10 bg-slate-900"}`}>
                <input type="radio" name="deliveryMethod" value={v} checked={delivery === v} onChange={() => setDelivery(v)} className="mr-2" />
                <b>{t}</b> <span className="text-sm text-slate-400">— {p}</span>
              </label>
            ))}
          </div>
          {delivery === "LIVRAISON" && (
            <>
              <textarea name="address" required rows={2} placeholder="Adresse de livraison complète (quartier, repère)" className={field} />
              {zones && <p className="whitespace-pre-line text-xs text-slate-400">{zones}</p>}
            </>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">3. Mode de paiement</h2>
          {allowed.map((k) => (
            <label key={k} className={`block cursor-pointer rounded-xl border p-4 ${payment === k ? "border-orange-500 bg-orange-500/10" : "border-white/10 bg-slate-900"}`}>
              <input type="radio" name="paymentMethod" value={k} checked={payment === k} onChange={() => setPay(k)} className="mr-2" />
              <b>{PAYMENTS[k].label}</b>
              {payment === k && <p className="mt-1 text-xs text-slate-300">{PAYMENTS[k].help}</p>}
            </label>
          ))}
        </section>

        <textarea name="notes" rows={2} placeholder="Remarques (facultatif)" className={field} />
      </div>

      <aside className="h-fit space-y-3 rounded-2xl bg-slate-900 p-6">
        <h2 className="font-semibold">Récapitulatif</h2>
        <ul className="space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.id} className="flex justify-between gap-2"><span>{i.name} × {i.quantity}</span><span>{fmt(i.total)}</span></li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-white/10 pt-3 text-sm">
          <p className="flex justify-between"><span>Sous-total</span><span>{fmt(subtotal)}</span></p>
          {tax > 0 && <p className="flex justify-between"><span>Taxe ({taxRate} %)</span><span>{fmt(tax)}</span></p>}
          <p className="flex justify-between"><span>Livraison</span><span>{fee > 0 ? fmt(fee) : "—"}</span></p>
          <p className="flex justify-between pt-2 text-lg font-bold"><span>Total</span><span className="text-orange-400">{fmt(total)}</span></p>
        </div>
        <Submit />
        <p className="text-xs text-slate-400">Le stock est réservé dès la confirmation. Le total définitif est recalculé par le serveur.</p>
      </aside>
    </form>
  );
}
