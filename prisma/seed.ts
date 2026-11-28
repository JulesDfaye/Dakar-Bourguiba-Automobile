import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const roles = [
    { name: "ADMINISTRATEUR", description: "Accès total à la plateforme" },
    { name: "GESTIONNAIRE", description: "Ventes, commandes, clients, stocks et interventions" },
    { name: "CLIENT", description: "Boutique, commandes, dépannage et documents" },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role,
    });
  }

  const adminRole = await prisma.role.findUnique({
    where: { name: "ADMINISTRATEUR" },
  });

  if (!adminRole) throw new Error("Rôle administrateur introuvable");

  const existingAdmin = await prisma.user.findUnique({
    where: { email: "admin@dakarbourguiba.sn" },
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: "Administrateur",
        email: "admin@dakarbourguiba.sn",
        passwordHash: await bcrypt.hash("Admin@2026", 12),
        roleId: adminRole.id,
      },
    });
  }

  await prisma.companySetting.upsert({
    where: { id: "settings" },
    update: {},
    create: {
      id: "settings",
      companyName: "DAKAR BOURGUIBA AUTOMOBILE",
      responsibleName: "Nar Ndiaye",
      address: "Dakar, Sénégal",
      phone1: "77 340 57 57",
      phone2: "77 316 78 78",
      email: "madjiguenesarr18@yahoo.fr",
      ninea: "0011656242",
      currency: "XOF",
    },
  });
}

main()
  .then(() => console.log("Initialisation terminée."))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
