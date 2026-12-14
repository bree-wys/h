import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarPlus, ListChecks, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getProperty, listCleaners } from "@/lib/data";
import { formatDateTime, formatDayShort, today } from "@/lib/dates";
import {
  addChecklistItem,
  addManualReservation,
  cancelReservationAction,
  deleteProperty,
  removeChecklistItem,
  syncPropertyAction,
  updateProperty,
} from "@/app/actions/properties";
import { CleaningCard } from "@/components/cleaning-card";
import { ActionForm, ConfirmSubmit, SubmitButton } from "@/components/forms";
import { PropertyForm } from "@/components/property-form";
import { EmptyState, PageHeader, PageSkeleton, Section } from "@/components/ui";

async function PropertyDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [data, cleaners] = await Promise.all([getProperty(id), listCleaners()]);
  if (!data) notFound();
  const { property: p, checklist, reservations, cleanings } = data;
  const t = today();
  const upcomingRes = reservations.filter((r) => r.endDate >= t && r.status === "confirmed");

  return (
    <>
      <PageHeader
        title={p.name}
        description={p.address || undefined}
        back={{ href: "/logements", label: "Logements" }}
        actions={
          p.icalUrl ? (
            <ActionForm action={syncPropertyAction.bind(null, p.id)} className="flex flex-col items-end gap-2">
              <SubmitButton className="btn-secondary" pendingLabel="Synchronisation…">
                <RefreshCw /> Synchroniser
              </SubmitButton>
            </ActionForm>
          ) : undefined
        }
      />

      {p.icalUrl && (
        <p className={`-mt-3 mb-6 text-sm ${p.lastSyncError ? "text-red-600" : "text-slate-500"}`}>
          {p.lastSyncError
            ? `Dernière synchronisation en erreur : ${p.lastSyncError}`
            : p.lastSyncedAt
              ? `Calendrier Airbnb synchronisé le ${formatDateTime(p.lastSyncedAt)}`
              : "Calendrier pas encore synchronisé"}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Section title="Prochains ménages">
            {cleanings.length === 0 ? (
              <p className="text-sm text-slate-500">Aucun ménage prévu.</p>
            ) : (
              <div className="space-y-3">
                {cleanings.map((c) => <CleaningCard key={c.id} c={c} />)}
              </div>
            )}
          </Section>

          <Section title="Réservations">
            {upcomingRes.length === 0 ? (
              <p className="mb-5 text-sm text-slate-500">
                Aucune réservation à venir{p.icalUrl ? "" : ". Reliez le calendrier Airbnb ou ajoutez une réservation à la main"}.
              </p>
            ) : (
              <ul className="mb-5 divide-y divide-slate-100">
                {upcomingRes.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-ink">
                        {formatDayShort(r.startDate)} → {formatDayShort(r.endDate)}
                      </p>
                      <p className="text-sm text-slate-500">
                        {r.label} · {r.source === "ical" ? "Airbnb" : "Saisie manuelle"}
                        {r.startDate <= t && r.endDate > t && (
                          <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">En cours</span>
                        )}
                      </p>
                    </div>
                    {r.source === "manual" && (
                      <form action={cancelReservationAction.bind(null, r.id)}>
                        <ConfirmSubmit className="btn-ghost" message="Annuler cette réservation et son ménage ?">
                          <X /> <span className="sr-only">Annuler</span>
                        </ConfirmSubmit>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <details className="group rounded-xl border border-slate-200 p-4">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-brand-700 [&_svg]:size-4">
                <CalendarPlus /> Ajouter une réservation à la main
              </summary>
              <ActionForm action={addManualReservation.bind(null, p.id)} className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="startDate">Arrivée</label>
                  <input className="input" type="date" id="startDate" name="startDate" required min={t} />
                </div>
                <div>
                  <label className="label" htmlFor="endDate">Départ</label>
                  <input className="input" type="date" id="endDate" name="endDate" required min={t} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="label">Nom ou référence</label>
                  <input className="input" id="label" name="label" placeholder="Ex. M. Dupont, Booking…" />
                </div>
                <div className="sm:col-span-2">
                  <SubmitButton>Ajouter</SubmitButton>
                </div>
              </ActionForm>
            </details>
          </Section>

          <Section title="Informations du logement">
            <PropertyForm
              action={updateProperty.bind(null, p.id)}
              property={p}
              cleaners={cleaners}
              submitLabel="Enregistrer"
            />
          </Section>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Section title="Liste de contrôle du ménage">
            {checklist.length === 0 ? (
              <EmptyState icon={<ListChecks />} title="Liste vide">
                Ajoutez les tâches que l&apos;agent doit cocher.
              </EmptyState>
            ) : (
              <ol className="mb-4 space-y-1">
                {checklist.map((item, i) => (
                  <li key={item.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                      {i + 1}
                    </span>
                    <span className="flex-1 text-sm text-slate-700">{item.label}</span>
                    <form action={removeChecklistItem.bind(null, item.id)}>
                      <button type="submit" className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Supprimer « ${item.label} »`}>
                        <X className="size-4" />
                      </button>
                    </form>
                  </li>
                ))}
              </ol>
            )}
            <form action={addChecklistItem.bind(null, p.id)} className="mt-4 flex gap-2">
              <input className="input" name="label" placeholder="Nouvelle tâche…" required aria-label="Nouvelle tâche" />
              <SubmitButton className="btn-secondary shrink-0">
                <Plus /> <span className="sr-only sm:not-sr-only">Ajouter</span>
              </SubmitButton>
            </form>
          </Section>

          <Section title="Zone de danger" className="border-red-200">
            <p className="mb-4 text-sm text-slate-500">
              Supprimer le logement efface aussi ses réservations, ses ménages et leurs photos.
            </p>
            <form action={deleteProperty.bind(null, p.id)}>
              <ConfirmSubmit message={`Supprimer définitivement « ${p.name} » ?`}>
                <Trash2 /> Supprimer le logement
              </ConfirmSubmit>
            </form>
          </Section>
        </div>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/logements/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PropertyDetail params={props.params} />
    </Suspense>
  );
}
