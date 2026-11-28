import { requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { saveDocumentLayout, uploadCompanyAsset } from "@/app/admin/uploads/actions";
import { Alert, Card, Field, PageTitle, btn, input } from "@/components/ui";

const assets = [
  { kind: "logo", title: "Logo", hint: "PNG ou JPEG", field: "logoUrl" },
  { kind: "stamp", title: "Cachet officiel", hint: "PNG avec fond transparent", field: "stampUrl" },
  { kind: "signature", title: "Signature manuscrite", hint: "PNG avec fond transparent", field: "signatureUrl" },
] as const;

export default async function DocumentsSettings({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  await requireAdmin();
  const { erreur } = await searchParams;
  const s = await prisma.companySetting.upsert({ where: { id: "settings" }, update: {}, create: { id: "settings" } });
  return (
    <>
      <PageTitle title="Logo, cachet et signature">
        <a href="/documents/apercu" target="_blank" rel="noopener noreferrer" className={btn}>Aperçu PDF</a>
        <a href="/documents/apercu?cachet=0&signature=0" target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Aperçu sans cachet</a>
      </PageTitle>
      <Alert message={erreur} />
      <div className="grid gap-6 md:grid-cols-3">
        {assets.map((a) => (
          <Card key={a.kind} title={a.title}>
            <div className="mb-3 flex h-28 items-center justify-center rounded-lg bg-slate-100">
              {s[a.field] ? <img src={s[a.field]!} alt={a.title} className="max-h-24 max-w-full object-contain" /> : <span className="text-sm text-slate-400">Aucun fichier</span>}
            </div>
            <form action={uploadCompanyAsset} encType="multipart/form-data" className="space-y-2">
              <input type="hidden" name="kind" value={a.kind} />
              <input type="file" name="file" accept={a.kind === "logo" ? "image/png,image/jpeg" : "image/png"} required className="block w-full text-sm" />
              <p className="text-xs text-slate-500">{a.hint} • 4 Mo max</p>
              <button className={btn}>Téléverser</button>
            </form>
          </Card>
        ))}
      </div>
      <Card title="Position et affichage sur les PDF" className="mt-6">
        <p className="mb-4 text-sm text-slate-500">Coordonnées en points (A4 = 595 × 842), mesurées depuis le coin inférieur gauche de la page. Vérifiez avec « Aperçu PDF ».</p>
        <form action={saveDocumentLayout} className="grid gap-4 md:grid-cols-3">
          <Field label="Cachet — X"><input name="stampX" type="number" defaultValue={s.stampX} className={input} /></Field>
          <Field label="Cachet — Y"><input name="stampY" type="number" defaultValue={s.stampY} className={input} /></Field>
          <Field label="Cachet — largeur"><input name="stampWidth" type="number" defaultValue={s.stampWidth} className={input} /></Field>
          <Field label="Signature — X"><input name="signatureX" type="number" defaultValue={s.signatureX} className={input} /></Field>
          <Field label="Signature — Y"><input name="signatureY" type="number" defaultValue={s.signatureY} className={input} /></Field>
          <Field label="Signature — largeur"><input name="signatureWidth" type="number" defaultValue={s.signatureWidth} className={input} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showStamp" defaultChecked={s.showStamp} /> Afficher le cachet</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showSignature" defaultChecked={s.showSignature} /> Afficher la signature</label>
          <div><button className={btn}>Enregistrer</button></div>
        </form>
      </Card>
    </>
  );
}
