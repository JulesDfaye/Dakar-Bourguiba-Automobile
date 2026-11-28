import { requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { saveSettings } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, btn, input } from "@/components/ui";

export default async function Parametres({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  await requireAdmin();
  const { erreur } = await searchParams;
  const s = await prisma.companySetting.findFirst();
  const v = (x?: string | null) => x ?? "";
  return (
    <>
      <PageTitle title="Paramètres" />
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
          <Field label="NINEA"><input name="ninea" defaultValue={v(s?.ninea)} className={input} /></Field>
          <Field label="Taux de taxe (%) — à confirmer avec votre comptable"><input name="taxRate" type="number" step="0.01" min="0" defaultValue={Number(s?.taxRate ?? 0)} className={input} /></Field>
          <Field label="Frais de livraison (FCFA)"><input name="deliveryFee" type="number" min="0" defaultValue={Number(s?.deliveryFee ?? 0)} className={input} /></Field>
          <Field label="Zones et conditions de livraison"><textarea name="deliveryZones" rows={3} defaultValue={v(s?.deliveryZones)} className={input} /></Field>
          <Field label="URL du logo"><input name="logoUrl" defaultValue={v(s?.logoUrl)} className={input} /></Field>
          <Field label="URL du cachet (PNG transparent)"><input name="stampUrl" defaultValue={v(s?.stampUrl)} className={input} /></Field>
          <Field label="URL de la signature"><input name="signatureUrl" defaultValue={v(s?.signatureUrl)} className={input} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showStamp" defaultChecked={s?.showStamp ?? true} /> Afficher le cachet sur les documents</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showSignature" defaultChecked={s?.showSignature ?? true} /> Afficher la signature</label>
          <div className="md:col-span-2"><button className={btn}>Enregistrer</button></div>
        </form>
      </Card>
    </>
  );
}
