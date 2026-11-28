import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(9),
  password: z.string().min(8),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Donnees invalides (mot de passe : 8 caracteres minimum)." }, { status: 400 });
  const { name, phone, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  if (await prisma.user.findUnique({ where: { email } })) return NextResponse.json({ error: "Un compte existe deja avec cet email." }, { status: 409 });
  const role = await prisma.role.findUnique({ where: { name: "CLIENT" } });
  if (!role) return NextResponse.json({ error: "Initialisation manquante (npx prisma db seed)." }, { status: 500 });

  const existing = await prisma.customer.findUnique({ where: { phone: phone.trim() }, include: { user: true } });
  if (existing?.user) return NextResponse.json({ error: "Ce numero est deja associe a un compte." }, { status: 409 });

  const [first, ...rest] = name.trim().split(" ");
  const customer =
    existing ??
    (await prisma.customer.create({ data: { firstName: first, lastName: rest.join(" ") || first, phone: phone.trim(), email } }).catch(() => null));
  if (!customer) return NextResponse.json({ error: "Email deja utilise." }, { status: 409 });

  await prisma.user.create({
    data: { name, email, phone: phone.trim(), passwordHash: await bcrypt.hash(password, 12), roleId: role.id, customerId: customer.id },
  });
  return NextResponse.json({ message: "Compte cree." }, { status: 201 });
}
