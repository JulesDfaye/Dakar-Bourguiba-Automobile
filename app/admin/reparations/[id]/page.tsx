import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { addPartAction, invoiceFromInterventionAction, removePartAction, updateInterventionAction } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, Table, btn, btnGhost, input } from "@/components/ui";
import { formatDate, formatXOF, label } from "@/lib/utils";

const statuses = ["NOUVEAU_DOSSIER", "ATTENTE_DIAGNOSTIC", "DEVIS_ATTENTE_VALIDATION", "EN_REPARATION", "ATTENTE_PIECES", "REPARATION_TERMINEE", "VEHICULE_LIVRE", "ANNULEE"];

export default async function ReparationDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const { id } = await params;
  const { erreur } = await searchParams;
  const i = await prisma.intervention.findUnique({
    where: { id },
    include: { customer: true, vehicle: true, service: true, parts: { include: { product: true } }, quotes: true, invoices: true },
  });
  if (!i) notFound();
  const closed = i.status === "VEHICULE_LIVRE" || i.status === "ANNULEE";
  return (
    <>
      <PageTitle title={`Dossier ${i.reference}`}>
        {!i.invoices.some((x) => x.status !== "ANNULEE") && (
          <form action={invoiceFromInterventionAction}><input type="hidden" name="id" value={i.id} /><button className={btn}>Créer la facture</button></form>
        )}
      </PageTitle>
      <Alert message={erreur} />
      <Card className="mb-6">
        <p>Client : <Link className="text-blue-800 underline" href={`/admin/clients/${i.customerId}`}>{i.customer.firstName} {i.customer.lastName}</Link> ({i.customer.phone})</p>
        <p>Véhicule : <Link className="text-blue-800 underline" href={`/admin/vehicules/${i.vehicleId}`}>{i.vehicle.plateNumber}</Link> — {i.vehicle.brand} {i.vehicle.model} • {i.mileage ?? i.vehicle.mileage} km</p>
        <p className="text-sm text-slate-500">Reçu le {formatDate(i.receivedAt)} • Prestation : {i.service?.name ?? "-"} • Problème : {i.problem}</p>
        {i.invoices.map((x) => <p key={x.id} className="text-sm">Facture : <Link className="text-blue-800 underline" href={`/admin/facturation/${x.id}`}>{x.reference}</Link> ({label(x.status)})</p>)}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Diagnostic, travaux et suivi">
          <form action={updateInterventionAction} className="space-y-3">
            <input type="hidden" name="id" value={i.id} />
            <Field label="Diagnostic"><textarea name="diagnosis" rows={3} defaultValue={i.diagnosis ?? ""} className={input} /></Field>
            <Field label="Travaux à effectuer"><textarea name="workToDo" rows={3} defaultValue={i.workToDo ?? ""} className={input} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Main-d’œuvre (FCFA)"><input name="laborCost" type="number" min="0" defaultValue={Number(i.laborCost)} className={input} /></Field>
              <Field label="Mécanicien"><input name="mechanicName" defaultValue={i.mechanicName ?? ""} className={input} /></Field>
              <Field label="Livraison prévue"><input name="expectedDelivery" type="date" defaultValue={i.expectedDelivery?.toISOString().slice(0, 10) ?? ""} className={input} /></Field>
              <Field label="Statut"><select name="status" defaultValue={i.status} className={input}>{statuses.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></Field>
            </div>
            <button className={btn}>Enregistrer</button>
          </form>
        </Card>
        <Card title="Pièces utilisées">
          <Table head={["Réf.", "Pièce", "Qté", "PU", "Total", ""]} empty={i.parts.length ? undefined : "Aucune pièce."}>
            {i.parts.map((p) => (
              <tr key={p.id}><td>{p.product.reference}</td><td>{p.product.name}</td><td>{p.quantity}</td><td>{formatXOF(p.unitPrice)}</td><td>{formatXOF(p.total)}</td>
                <td>{!closed && <form action={removePartAction}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="partId" value={p.id} /><button className="text-red-600 underline">Retirer</button></form>}</td></tr>
            ))}
          </Table>
          {!closed && (
            <form action={addPartAction} className="mt-4 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={i.id} />
              <input name="reference" required placeholder="Référence pièce" className={`${input} w-48`} />
              <input name="quantity" type="number" min="1" defaultValue={1} className={`${input} w-24`} />
              <button className={btnGhost}>Ajouter (sortie de stock)</button>
            </form>
          )}
          <div className="mt-4 space-y-1 border-t pt-3 text-sm">
            <p className="flex justify-between"><span>Pièces</span><b>{formatXOF(i.partsCost)}</b></p>
            <p className="flex justify-between"><span>Main-d’œuvre</span><b>{formatXOF(i.laborCost)}</b></p>
            <p className="flex justify-between text-base"><span>Total</span><b>{formatXOF(i.totalAmount)}</b></p>
          </div>
        </Card>
      </div>
    </>
  );
}
