import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export type AppRole = "ADMINISTRATEUR" | "GESTIONNAIRE" | "CLIENT";

export async function requireRole(roles: AppRole[]) {
  const session = await auth();
  if (!session?.user) redirect("/connexion");
  if (!roles.includes(session.user.role as AppRole)) redirect("/acces-refuse");
  return session;
}

export const requireAdmin = () => requireRole(["ADMINISTRATEUR"]);
export const requireStaff = () => requireRole(["ADMINISTRATEUR", "GESTIONNAIRE"]);
export const requireClient = () => requireRole(["CLIENT"]);
