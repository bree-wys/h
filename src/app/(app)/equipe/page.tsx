import { Suspense } from "react";
import type { Metadata } from "next";
import { Phone, UserPlus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listTeam } from "@/lib/data";
import { createMember, resetMemberPassword, toggleMemberActive } from "@/app/actions/team";
import { ActionForm, SubmitButton } from "@/components/forms";
import { PageHeader, PageSkeleton, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Équipe" };

async function Team() {
  const me = await requireAdmin();
  const team = await listTeam();

  return (
    <>
      <PageHeader title="Équipe" description="Agents de ménage et administrateurs." />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-3">
          {team.map((m) => (
            <div key={m.id} className={`card p-5 ${m.active ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-full bg-brand-100 font-semibold text-brand-800">
                    {m.name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-ink">
                      {m.name} {m.id === me.id && <span className="text-sm font-normal text-slate-400">(vous)</span>}
                    </p>
                    <p className="text-sm text-slate-500">{m.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${m.role === "admin" ? "bg-violet-100 text-violet-700" : "bg-brand-50 text-brand-700"}`}>
                    {m.role === "admin" ? "Administrateur" : "Agent de ménage"}
                  </span>
                  {!m.active && <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600">Désactivé</span>}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
                {m.phone && (
                  <a href={`tel:${m.phone}`} className="flex items-center gap-1.5 hover:text-brand-700">
                    <Phone className="size-4" /> {m.phone}
                  </a>
                )}
                {m.role === "cleaner" && <span>{m.upcomingCount} ménage(s) à venir</span>}
              </div>
              {m.id !== me.id && (
                <details className="mt-4 border-t border-slate-100 pt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-brand-700">Gérer le compte</summary>
                  <div className="mt-4 space-y-4">
                    <ActionForm action={resetMemberPassword.bind(null, m.id)} className="space-y-2">
                      <label className="label" htmlFor={`pw-${m.id}`}>Nouveau mot de passe</label>
                      <div className="flex gap-2">
                        <input className="input" id={`pw-${m.id}`} name="password" type="text" minLength={8} required />
                        <SubmitButton className="btn-secondary shrink-0">Changer</SubmitButton>
                      </div>
                    </ActionForm>
                    <form action={toggleMemberActive.bind(null, m.id)}>
                      <SubmitButton className={m.active ? "btn-danger" : "btn-secondary"}>
                        {m.active ? "Désactiver le compte" : "Réactiver le compte"}
                      </SubmitButton>
                    </form>
                  </div>
                </details>
              )}
            </div>
          ))}
        </div>

        <div className="lg:col-span-2">
          <Section title={<span className="flex items-center gap-2"><UserPlus className="size-4" /> Ajouter un membre</span>}>
            <ActionForm action={createMember}>
              <div>
                <label className="label" htmlFor="name">Nom complet *</label>
                <input className="input" id="name" name="name" required />
              </div>
              <div>
                <label className="label" htmlFor="email">Email *</label>
                <input className="input" id="email" name="email" type="email" required />
                <p className="hint">Sert d&apos;identifiant de connexion.</p>
              </div>
              <div>
                <label className="label" htmlFor="phone">Téléphone</label>
                <input className="input" id="phone" name="phone" type="tel" />
              </div>
              <div>
                <label className="label" htmlFor="password">Mot de passe provisoire *</label>
                <input className="input" id="password" name="password" type="text" minLength={8} required />
                <p className="hint">8 caractères minimum. La personne pourra le changer.</p>
              </div>
              <div>
                <label className="label" htmlFor="role">Rôle</label>
                <select className="input" id="role" name="role" defaultValue="cleaner">
                  <option value="cleaner">Agent de ménage</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
              <SubmitButton>Créer le compte</SubmitButton>
            </ActionForm>
          </Section>
        </div>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Team />
    </Suspense>
  );
}
