import { signDoc } from "@/lib/doc-token";

const btn = "rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100";

function waNumber(phone?: string | null) {
  const d = (phone ?? "").replace(/\D/g, "");
  if (!d) return "";
  return d.length === 9 ? `221${d}` : d;
}

/** Boutons : apercu, telechargement, impression, WhatsApp, email. */
export function DocumentActions({ kind, id, reference, phone, email }: { kind: "facture" | "devis"; id: string; reference: string; phone?: string | null; email?: string | null }) {
  const base = process.env.AUTH_URL ?? "";
  const link = `${base}/documents/public/${kind}/${id}?t=${signDoc(kind, id)}`;
  const msg = `Bonjour, voici votre document ${reference} (Dakar Bourguiba Automobile) : ${link}`;
  const wa = waNumber(phone);
  return (
    <div className="flex flex-wrap gap-2">
      <a className={btn} href={`/documents/${kind}/${id}`} target="_blank" rel="noopener noreferrer">Aperçu / Imprimer</a>
      <a className={btn} href={`/documents/${kind}/${id}?download=1`}>Télécharger</a>
      <a className={btn} href={`/documents/${kind}/${id}?cachet=0&signature=0`} target="_blank" rel="noopener noreferrer">Sans cachet ni signature</a>
      {wa && <a className={btn} href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">Envoyer par WhatsApp</a>}
      {email && <a className={btn} href={`mailto:${email}?subject=${encodeURIComponent(reference)}&body=${encodeURIComponent(msg)}`}>Envoyer par email</a>}
    </div>
  );
}
