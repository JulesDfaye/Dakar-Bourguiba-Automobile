import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const registerSchema = z.object({
  name: z.string().min(2, "Nom trop court"),
  email: z.string().email("Email invalide"),
  phone: z.string().min(9, "Numéro de téléphone invalide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = registerSchema.safeParse(body);

    if (!data.success) {
      return NextResponse.json(
        { error: "Données invalides", details: data.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, email, phone, password } = data.data;

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cet email." },
        { status: 409 }
      );
    }

    const clientRole = await prisma.role.findUnique({
      where: { name: "CLIENT" },
    });

    if (!clientRole) {
      return NextResponse.json(
        { error: "Rôle client introuvable. Exécutez le script d’initialisation." },
        { status: 500 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const customer = await prisma.customer.create({
      data: {
        firstName: name.split(" ")[0],
        lastName: name.split(" ").slice(1).join(" ") || name,
        phone,
        email: email.toLowerCase(),
        type: "PARTICULIER",
      },
    });

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        phone,
        passwordHash,
        roleId: clientRole.id,
        customerId: customer.id,
      },
    });

    return NextResponse.json(
      { message: "Compte créé avec succès.", userId: user.id },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Erreur lors de la création du compte." },
      { status: 500 }
    );
  }
}
