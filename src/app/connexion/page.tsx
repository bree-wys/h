import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, hasAnyUser } from "@/lib/auth";
import { login, setupAdmin } from "@/app/actions/auth";
import { ActionForm, SubmitButton } from "@/components/forms";
import { LogoMark } from "@/components/logo";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Connexion" };

async function AuthForm() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/tableau-de-bord" : "/missions");

  if (!(await hasAnyUser())) {
    return (
      <>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Bienvenue sur Home Care</h1>
        <p className="mt-1 mb-6 text-slate-500">
          Créez le compte administrateur pour commencer.
        </p>
        <ActionForm action={setupAdmin}>
          <div>
            <label className="label" htmlFor="name">Votre nom</label>
            <input className="input" id="name" name="name" required autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Mot de passe</label>
            <input className="input" id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
            <p className="hint">8 caractères minimum.</p>
          </div>
          <SubmitButton className="btn-primary btn-lg w-full">Créer mon compte</SubmitButton>
        </ActionForm>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Connexion</h1>
      <p className="mt-1 mb-6 text-slate-500">Accédez à vos logements et à vos ménages.</p>
      <ActionForm action={login}>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        <SubmitButton className="btn-primary btn-lg w-full" pendingLabel="Connexion…">
          Se connecter
        </SubmitButton>
      </ActionForm>
    </>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <LogoMark className="mb-8 size-12" />
          <Suspense
            fallback={
              <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            }
          >
            <AuthForm />
          </Suspense>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-brand-700 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#14b8a6_0,transparent_45%),radial-gradient(circle_at_80%_90%,#134e4a_0,transparent_50%)]" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <p className="max-w-md text-3xl font-bold leading-tight">
            Vos logements prêts à temps, à chaque arrivée.
          </p>
          <ul className="mt-6 space-y-2 text-brand-100">
            <li>• Réservations Airbnb importées automatiquement</li>
            <li>• Ménages planifiés au départ de chaque voyageur</li>
            <li>• Suivi en direct avec liste de contrôle et photos</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
