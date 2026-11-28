import { prisma } from "@/lib/prisma";

export default async function Contact() {
  const s = await prisma.companySetting.findFirst();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Contact</h1>
      <div className="mt-6 space-y-2 rounded-2xl bg-slate-900 p-6">
        <p className="text-lg font-semibold">{s?.companyName ?? "Dakar Bourguiba Automobile"}</p>
        <p>{s?.address}</p>
        <p>Téléphone / WhatsApp : {s?.phone1 ?? "77 340 57 57"} ou {s?.phone2 ?? "77 316 78 78"}</p>
        <p>Email : {s?.email ?? "Familly79@gmail.com"}</p>
        <a href={`https://wa.me/${s?.whatsapp ?? "221773405757"}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-xl bg-green-500 px-6 py-3 font-semibold hover:bg-green-600">Écrire sur WhatsApp</a>
      </div>
    </main>
  );
}
