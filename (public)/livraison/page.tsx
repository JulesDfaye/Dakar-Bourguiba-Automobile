import { prisma } from "@/lib/prisma";
import { formatXOF } from "@/lib/utils";

export default async function Livraison() {
  const s = await prisma.companySetting.findFirst();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Livraison et retrait</h1>
      <div className="mt-6 space-y-4 rounded-2xl bg-slate-900 p-6 text-slate-300">
        <p><b className="text-white">Retrait au garage :</b> gratuit, à {s?.address}.</p>
        <p><b className="text-white">Livraison :</b> frais actuels {formatXOF(s?.deliveryFee ?? 0)}.</p>
        {s?.deliveryZones ? <p className="whitespace-pre-line"><b className="text-white">Zones et conditions :</b>{"\n"}{s.deliveryZones}</p> : <p>Les zones et conditions seront précisées par l’entreprise.</p>}
        <p>Modes de paiement : Wave, Orange Money (validation manuelle), paiement à la livraison, espèces en boutique, virement bancaire.</p>
      </div>
    </main>
  );
}
