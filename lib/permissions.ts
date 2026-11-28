import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export type AllowedRole = "ADMINISTRATEUR" | "GESTIONNAIRE" | "CLIENT";

export async function requireRole(allowedRoles: AllowedRole[]) {
  const session = await auth();

  if (!session?.user) {
    redirect("/connexion");
  }

  const role = session.user.role as AllowedRole;

  if (!allowedRoles.includes(role)) {
    redirect("/acces-refuse");
  }

  return session;
}

export async function requireAdmin() {
  return requireRole(["ADMINISTRATEUR"]);
}

export async function requireStaff() {
  return requireRole(["ADMINISTRATEUR", "GESTIONNAIRE"]);
}

export async function requireClient() {
  return requireRole(["CLIENT"]);
}
