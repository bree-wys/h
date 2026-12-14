import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Clock,
  KeyRound,
  LogIn,
  MapPin,
  NotebookPen,
  Play,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCleaning, listCleaners } from "@/lib/data";
import { formatDateTime, formatDayLong, relativeDay } from "@/lib/dates";
import {
  assignCleaner,
  deleteCleaning,
  deletePhoto,
  finishCleaning,
  reopenCleaning,
  saveNotes,
  startCleaning,
  toggleCheck,
  uploadPhotos,
} from "@/app/actions/cleanings";
import { ActionForm, AutoSubmitSelect, ConfirmSubmit, SubmitButton } from "@/components/forms";
import { PhotoUploader } from "@/components/photo-uploader";
import { AlertBadge, PageHeader, PageSkeleton, Section, StatusBadge } from "@/components/ui";

async function CleaningDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const data = await getCleaning(id);
  if (!data) notFound();
  const { cleaning: c, property: p, checklist, photos, reservation } = data;
  const isAdmin = user.role === "admin";
  if (!isAdmin && c.cleanerId !== user.id) redirect("/missions");

  const checked = new Set(c.checkedItems);
  const doneCount = checklist.filter((i) => checked.has(i.id)).length;
  const progress = checklist.length ? Math.round((doneCount / checklist.length) * 100) : 0;
  const cleaners = isAdmin ? await listCleaners() : [];
  const mapsUrl = p.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address)}`
    : null;

  return (
    <>
      <PageHeader
        title={p.name}
        back={isAdmin ? { href: "/menages", label: "Ménages" } : { href: "/missions", label: "Mes missions" }}
        description={
          <span className="flex flex-wrap items-center gap-2 [&>span:first-child]:inline-block">
            <span className="first-letter:uppercase">{formatDayLong(c.date)}</span>
            <StatusBadge status={c.status} />
            {c.alert && <AlertBadge {...c.alert} />}
          </span>
        }
      />

      {/* Action principale */}
      <div className="card mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-slate-600">
          {c.status === "done" && c.completedAt
            ? `Terminé le ${formatDateTime(c.completedAt)}`
            : c.status === "in_progress" && c.startedAt
              ? `Commencé le ${formatDateTime(c.startedAt)} · ${doneCount}/${checklist.length} tâches`
              : `Départ des voyageurs à ${p.checkoutTime}`}
        </div>
        {c.status === "todo" && (
          <form action={startCleaning.bind(null, c.id)}>
            <SubmitButton className="btn-primary btn-lg w-full sm:w-auto"><Play /> Commencer le ménage</SubmitButton>
          </form>
        )}
        {c.status === "in_progress" && (
          <form action={finishCleaning.bind(null, c.id)}>
            {doneCount < checklist.length ? (
              <ConfirmSubmit
                className="btn-primary btn-lg w-full sm:w-auto"
                message={`${checklist.length - doneCount} tâche(s) non cochée(s). Terminer quand même ?`}
              >
                <CheckCircle2 /> Ménage terminé
              </ConfirmSubmit>
            ) : (
              <SubmitButton className="btn-primary btn-lg w-full sm:w-auto"><CheckCircle2 /> Ménage terminé</SubmitButton>
            )}
          </form>
        )}
        {c.status === "done" && (
          <form action={reopenCleaning.bind(null, c.id)}>
            <SubmitButton className="btn-secondary w-full sm:w-auto"><RotateCcw /> Rouvrir</SubmitButton>
          </form>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Section
            title="Liste de contrôle"
            actions={<span className="text-sm font-semibold text-brand-700">{progress} %</span>}
          >
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            {checklist.length === 0 ? (
              <p className="text-sm text-slate-500">Aucune tâche définie pour ce logement.</p>
            ) : (
              <ul className="space-y-2">
                {checklist.map((item) => {
                  const on = checked.has(item.id);
                  return (
                    <li key={item.id}>
                      <form action={toggleCheck.bind(null, c.id, item.id)}>
                        <button
                          type="submit"
                          aria-pressed={on}
                          className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[15px] transition ${
                            on
                              ? "border-brand-200 bg-brand-50 text-slate-500 line-through"
                              : "border-slate-200 bg-white text-ink hover:border-brand-300"
                          }`}
                        >
                          {on ? (
                            <CheckCircle2 className="size-6 shrink-0 text-brand-600" />
                          ) : (
                            <Circle className="size-6 shrink-0 text-slate-300" />
                          )}
                          {item.label}
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title="Photos après ménage">
            {photos.length > 0 && (
              <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photos.map((ph) => (
                  <div key={ph.id} className="group relative aspect-square overflow-hidden rounded-lg bg-slate-100">
                    <a href={`/api/photos/${ph.id}`} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/photos/${ph.id}`} alt="Photo du ménage" className="size-full object-cover" loading="lazy" />
                    </a>
                    <form action={deletePhoto.bind(null, ph.id)} className="absolute top-1 right-1">
                      <ConfirmSubmit
                        message="Supprimer cette photo ?"
                        className="grid size-7 place-items-center rounded-full bg-black/60 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <X className="size-4" />
                        <span className="sr-only">Supprimer</span>
                      </ConfirmSubmit>
                    </form>
                  </div>
                ))}
              </div>
            )}
            <PhotoUploader action={uploadPhotos.bind(null, c.id)} />
          </Section>

          <Section title={<span className="flex items-center gap-2"><NotebookPen className="size-4" /> Remarques</span>}>
            <ActionForm action={saveNotes.bind(null, c.id)} className="space-y-3">
              <textarea
                className="input min-h-28"
                name="notes"
                defaultValue={c.notes}
                aria-label="Remarques"
                placeholder="Objet oublié, casse, produit à racheter…"
              />
              <SubmitButton className="btn-secondary">Enregistrer la remarque</SubmitButton>
            </ActionForm>
          </Section>
        </div>

        <div className="order-first space-y-6 lg:order-none lg:col-span-2">
          <Section title="Logement">
            <ul className="space-y-4 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-brand-600">
              {p.address && (
                <li className="flex gap-3">
                  <MapPin />
                  <div>
                    <p className="text-ink">{p.address}</p>
                    {mapsUrl && (
                      <a href={mapsUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">
                        Ouvrir l&apos;itinéraire
                      </a>
                    )}
                  </div>
                </li>
              )}
              <li className="flex gap-3">
                <Clock />
                <p className="text-ink">Départ des voyageurs : {p.checkoutTime}</p>
              </li>
              <li className="flex gap-3">
                <LogIn />
                <p className="text-ink">
                  {c.nextCheckin
                    ? `Prochaine arrivée : ${relativeDay(c.nextCheckin).toLowerCase()} à ${p.checkinTime}`
                    : "Pas de prochaine arrivée connue"}
                </p>
              </li>
              {p.accessInfo && (
                <li className="flex gap-3">
                  <KeyRound />
                  <p className="whitespace-pre-line text-ink">{p.accessInfo}</p>
                </li>
              )}
            </ul>
            {p.notes && (
              <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                <p className="mb-1 font-semibold">Consignes</p>
                <p className="whitespace-pre-line">{p.notes}</p>
              </div>
            )}
            {reservation && isAdmin && (
              <p className="mt-4 text-xs text-slate-500">Lié à : {reservation.label}</p>
            )}
          </Section>

          {isAdmin && (
            <Section title="Agent assigné">
              <form action={assignCleaner.bind(null, c.id)}>
                <AutoSubmitSelect name="cleanerId" defaultValue={c.cleanerId ?? ""} label="Agent assigné">
                  <option value="">— Non assigné —</option>
                  {cleaners.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </AutoSubmitSelect>
              </form>
              <form action={deleteCleaning.bind(null, c.id)} className="mt-6 border-t border-slate-100 pt-4">
                <ConfirmSubmit message="Supprimer ce ménage ?" className="btn-danger w-full">
                  <Trash2 /> Supprimer ce ménage
                </ConfirmSubmit>
              </form>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/menages/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CleaningDetail params={props.params} />
    </Suspense>
  );
}
