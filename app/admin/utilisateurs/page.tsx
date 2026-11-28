import { requireAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createStaffUser, toggleUser } from "@/app/admin/actions";
import { Alert, Card, Field, PageTitle, Table, btn, btnGhost, input } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export default async function Utilisateurs({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  await requireAdmin();
  const { erreur } = await searchParams;
  const users = await prisma.user.findMany({ include: { role: true }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Utilisateurs" />
      <Alert message={erreur} />
      <Card title="Créer un compte du personnel" className="mb-6">
        <form action={createStaffUser} className="grid gap-3 md:grid-cols-5">
          <Field label="Nom"><input name="name" required className={input} /></Field>
          <Field label="Email"><input name="email" type="email" required className={input} /></Field>
          <Field label="Mot de passe (10 car. min.)"><input name="password" type="password" minLength={10} required className={input} /></Field>
          <Field label="Rôle"><select name="role" className={input}><option value="GESTIONNAIRE">Gestionnaire</option><option value="ADMINISTRATEUR">Administrateur</option></select></Field>
          <div className="flex items-end"><button className={btn}>Créer</button></div>
        </form>
      </Card>
      <Card>
        <Table head={["Nom", "Email", "Rôle", "Créé le", "Actif", ""]}>
          {users.map((u) => (
            <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role.name}</td><td>{formatDate(u.createdAt)}</td><td>{u.isActive ? "Oui" : "Non"}</td>
              <td><form action={toggleUser}><input type="hidden" name="id" value={u.id} /><button className={btnGhost}>{u.isActive ? "Désactiver" : "Activer"}</button></form></td></tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
