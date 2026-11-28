import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  for (const r of [
    { name: "ADMINISTRATEUR" as const, description: "Acces total" },
    { name: "GESTIONNAIRE" as const, description: "Ventes, commandes, clients, stocks, garage, facturation" },
    { name: "CLIENT" as const, description: "Boutique, commandes, depannage, documents" },
  ]) {
    await prisma.role.upsert({ where: { name: r.name }, update: {}, create: r });
  }

  const email = (process.env.SEED_ADMIN_EMAIL ?? "").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (!email || password.length < 10) {
    throw new Error("Definissez SEED_ADMIN_EMAIL et SEED_ADMIN_PASSWORD (10 caracteres minimum) dans .env");
  }
  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: "ADMINISTRATEUR" } });
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: "Administrateur", email, passwordHash: await bcrypt.hash(password, 12), roleId: adminRole.id },
  });

  const contact = { phone1: "77 340 57 57", phone2: "77 316 78 78", whatsapp: "221773405757", email: "Familly79@gmail.com" };
  await prisma.companySetting.upsert({
    where: { id: "settings" },
    update: contact,
    create: { id: "settings", companyName: "DAKAR BOURGUIBA AUTOMOBILE", responsibleName: "Nar Ndiaye", address: "Dakar Bourguiba, Senegal", ninea: "0011656242", ...contact },
  });

  const services = ["Depannage automobile", "Reparation mecanique", "Vidange", "Entretien periodique", "Diagnostic automobile", "Reparation moteur", "Freinage", "Suspension", "Electricite automobile", "Climatisation", "Pneumatiques"];
  for (const name of services) await prisma.service.upsert({ where: { name }, update: {}, create: { name } });
  console.log("Initialisation terminee.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
