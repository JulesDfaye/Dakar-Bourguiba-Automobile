"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error ?? "Erreur lors de la création du compte.");
    router.push("/connexion");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl bg-slate-900 p-8 text-white shadow-xl">
        <h1 className="text-2xl font-bold">Créer un compte client</h1>
        <input placeholder="Nom complet" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-orange-500" />
        <input type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-orange-500" />
        <input placeholder="Téléphone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-orange-500" />
        <input type="password" placeholder="Mot de passe (8 caractères min.)" minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-orange-500" />
        {error && <p className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</p>}
        <button disabled={loading} className="w-full rounded-lg bg-orange-500 px-4 py-3 font-semibold disabled:opacity-50">{loading ? "Création..." : "Créer mon compte"}</button>
        <p className="text-center text-sm text-slate-400">Déjà inscrit ? <Link href="/connexion" className="text-orange-400">Se connecter</Link></p>
      </form>
    </main>
  );
}
