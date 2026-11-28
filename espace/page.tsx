import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Espace() {
  const session = await auth();
  if (!session?.user) redirect("/connexion");
  redirect(session.user.role === "CLIENT" ? "/mon-compte" : "/admin/tableau-de-bord");
}
