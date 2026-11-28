import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge, Card, PageTitle, Table, btn } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export default async function Clients({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const customers = await prisma.customer.findMany({
    where: q ? { OR: [
      { firstName: { contains: q, mode: "insensitive" } }, { lastName: { contains: q, mode: "insensitive" } }, { phone: { contains: q } },
      { vehicles: { some: { plateNumber: { contains: q, mode: "insensitive" } } } },
    ] } : undefined,
    include: { vehicles: true }, orderBy: { createdAt: "desc" }, take: 200,
  });
  return (
    <>
      <PageTitle title="Clients"><Link href="/admin/clients/nouveau" className={btn}>Nouveau client</Link></PageTitle>
      <Card>
        <form className="mb-4"><input name="q" defaultValue={q} placeholder="Nom, téléphone ou immatriculation" className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 text-sm" /></form>
        <Table head={["Client", "Téléphone", "Type", "Véhicules", "Inscrit le"]} empty={customers.length ? undefined : "Aucun client."}>
          {customers.map((c) => (
            <tr key={c.id}>
              <td><Link className="text-blue-800 underline" href={`/admin/clients/${c.id}`}>{c.firstName} {c.lastName}</Link></td><td>{c.phone}</td>
              <td><Badge>{c.type}</Badge></td><td>{c.vehicles.map((v) => v.plateNumber).join(", ")}</td><td>{formatDate(c.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
