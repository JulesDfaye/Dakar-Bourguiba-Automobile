import Link from "next/link";
import { requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { saveSettings } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, btn, btnGhost, input } from "@/components/ui";

export default async function Parametres({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  await requireAdmin();
  const { erreur } = await searchParams;
  const s = await prisma.companySetting.findFirst();
  const v = (x?: string | null) => x ?? "";
  return (
    <>
      <PageTitle title="Paramètres"><Link href="/admin/parametres/documents" className={btnGhost}>Logo, cachet et signature</Link></PageTitle>
      <Alert message={erreur} />
      <Card>
        <form action={saveSettings} className="grid gap-4 md:grid-cols-2">
          <Field label="Raison sociale"><input name="companyName" required defaultValue={v(s?.companyName)} className={input} /></Field>
          <Field label="Responsable"><input name="responsibleName" defaultValue={v(s?.responsibleName)} className={input} /></Field>
          <Field label="Adresse"><input name="address" defaultValue={v(s?.address)} className={input} /></Field>
          <Field label="Email"><input name="email" defaultValue={v(s?.email)} className={input} /></Field>
          <Field label="Téléphone 1"><input name="phone1" defaultValue={v(s?.phone1)} className={input} /></Field>
          <Field label="Téléphone 2"><input name="phone2" defaultValue={v(s?.phone2)} className={input} /></Field>
          <Field label="WhatsApp (format international sans +, ex. 22177...)"><input name="whatsapp" defaultValue={v(s?.whatsapp)} className={input} /></Field>
          <Field label="NINEA (affiché sur les PDF)"><input name="ninea" defaultValue={v(s?.ninea)} className={input} /></Field>
          <Field label="Taux de taxe (%) — à confirmer avec votre comptable"><input name="taxRate" type="number" step="0.01" min="0" defaultValue={Number(s?.taxRate ?? 0)} className={input} /></Field>
          <Field label="Frais de livraison (FCFA)"><input name="deliveryFee" type="number" min="0" defaultValue={Number(s?.deliveryFee ?? 0)} className={input} /></Field>
          <Field label="Zones et conditions de livraison"><textarea name="deliveryZones" rows={3} defaultValue={v(s?.deliveryZones)} className={input} /></Field>
          <div className="md:col-span-2"><button className={btn}>Enregistrer</button></div>
        </form>
      </Card>
    </>
  );
}
