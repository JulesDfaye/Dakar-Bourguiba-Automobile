import { createCustomer } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, btn, input } from "@/components/ui";

export default async function NouveauClient({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <>
      <PageTitle title="Nouveau client" />
      <Alert message={erreur} />
      <Card>
        <form action={createCustomer} className="grid gap-4 md:grid-cols-2">
          <Field label="Prénom *"><input name="firstName" required className={input} /></Field>
          <Field label="Nom *"><input name="lastName" required className={input} /></Field>
          <Field label="Téléphone *"><input name="phone" required className={input} /></Field>
          <Field label="WhatsApp"><input name="whatsapp" className={input} /></Field>
          <Field label="Email"><input name="email" type="email" className={input} /></Field>
          <Field label="Adresse"><input name="address" className={input} /></Field>
          <Field label="Type"><select name="type" className={input}><option value="PARTICULIER">Particulier</option><option value="PROFESSIONNEL">Professionnel</option></select></Field>
          <div className="md:col-span-2"><button className={btn}>Créer</button></div>
        </form>
      </Card>
    </>
  );
}
