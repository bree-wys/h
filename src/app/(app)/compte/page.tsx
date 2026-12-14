import { Suspense } from "react";
import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { changeOwnPassword, logout } from "@/app/actions/auth";
import { ActionForm, SubmitButton } from "@/components/forms";
import { PageHeader, PageSkeleton, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Mon compte" };

async function Account() {
  const user = await requireUser();
  return (
    <div className="max-w-xl space-y-6">
      <PageHeader title="Mon compte" description={`${user.name} · ${user.email}`} />
      <Section title="Changer de mot de passe">
        <ActionForm action={changeOwnPassword}>
          <div>
            <label className="label" htmlFor="current">Mot de passe actuel</label>
            <input className="input" id="current" name="current" type="password" required autoComplete="current-password" />
          </div>
          <div>
            <label className="label" htmlFor="next">Nouveau mot de passe</label>
            <input className="input" id="next" name="next" type="password" minLength={8} required autoComplete="new-password" />
          </div>
          <SubmitButton>Enregistrer</SubmitButton>
        </ActionForm>
      </Section>
      <form action={logout}>
        <button type="submit" className="btn-secondary w-full">
          <LogOut /> Se déconnecter
        </button>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Account />
    </Suspense>
  );
}
