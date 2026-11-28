import Link from "next/link";

export default function AccessDeniedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="max-w-md rounded-2xl bg-slate-900 p-8 text-center">
        <h1 className="text-2xl font-bold text-white">Accès refusé</h1>
        <p className="mt-3 text-slate-400">Vous n’avez pas les autorisations nécessaires pour accéder à cette page.</p>
        <Link href="/" className="mt-6 inline-block rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white">
          Retour à l’accueil
        </Link>
      </div>
    </main>
  );
}
