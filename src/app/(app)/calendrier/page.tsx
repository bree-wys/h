import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getCalendar } from "@/lib/data";
import { addDays, diffDays, isValidDay, today } from "@/lib/dates";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Calendrier" };

const DAYS = 14;
const dayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short" });
const monthFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "long", year: "numeric" });

async function Calendar({ searchParams }: { searchParams: Promise<{ debut?: string }> }) {
  await requireAdmin();
  const { debut } = await searchParams;
  const t = today();
  const from = debut && isValidDay(debut) ? debut : addDays(t, -1);
  const cal = await getCalendar(from, DAYS);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(from, i));

  if (cal.properties.length === 0) {
    return (
      <>
        <PageHeader title="Calendrier" />
        <EmptyState icon={<Sparkles />} title="Aucun logement">
          Ajoutez un logement pour voir son calendrier.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Calendrier"
        description={<span className="capitalize">{monthFmt.format(new Date(from + "T00:00:00Z"))}</span>}
        actions={
          <div className="flex gap-2">
            <Link href={`/calendrier?debut=${addDays(from, -7)}`} className="btn-secondary" aria-label="Semaine précédente"><ChevronLeft /></Link>
            <Link href="/calendrier" className="btn-secondary">Aujourd&apos;hui</Link>
            <Link href={`/calendrier?debut=${addDays(from, 7)}`} className="btn-secondary" aria-label="Semaine suivante"><ChevronRight /></Link>
          </div>
        }
      />

      <div className="card overflow-x-auto">
        <div
          className="grid min-w-[900px]"
          style={{ gridTemplateColumns: `180px repeat(${DAYS}, minmax(52px, 1fr))` }}
        >
          {/* En-tête des jours */}
          <div className="sticky left-0 z-10 border-b border-slate-200 bg-white" />
          {days.map((d) => (
            <div
              key={d}
              className={`border-b border-l border-slate-200 py-2 text-center text-xs ${d === t ? "bg-brand-50 font-bold text-brand-700" : "text-slate-500"}`}
            >
              <div className="capitalize">{dayFmt.format(new Date(d + "T00:00:00Z")).replace(".", "")}</div>
              <div className="text-base font-semibold text-ink">{Number(d.slice(8))}</div>
            </div>
          ))}

          {/* Une ligne par logement */}
          {cal.properties.map((p) => {
            const res = cal.reservations.filter((r) => r.propertyId === p.id);
            const cleans = cal.cleanings.filter((c) => c.propertyId === p.id);
            return (
              <div key={p.id} className="contents">
                <Link
                  href={`/logements/${p.id}`}
                  className="sticky left-0 z-10 flex items-center gap-2 truncate border-b border-slate-100 bg-white px-4 py-4 text-sm font-semibold text-ink hover:text-brand-700"
                >
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="truncate">{p.name}</span>
                </Link>
                <div
                  className="relative grid border-b border-slate-100"
                  style={{ gridColumn: `span ${DAYS}`, gridTemplateColumns: `repeat(${DAYS}, minmax(52px, 1fr))` }}
                >
                  {days.map((d) => (
                    <div key={d} className={`border-l border-slate-100 ${d === t ? "bg-brand-50/50" : ""}`} />
                  ))}
                  {/* Séjours : de midi le jour d'arrivée à midi le jour de départ */}
                  {res.map((r) => {
                    const start = Math.max(diffDays(from, r.startDate) + 0.5, 0);
                    const end = Math.min(diffDays(from, r.endDate) + 0.5, DAYS);
                    if (end <= start) return null;
                    return (
                      <div
                        key={r.id}
                        title={r.label}
                        className="absolute top-2.5 h-7 truncate rounded-md px-2 text-xs leading-7 font-medium text-white"
                        style={{
                          left: `calc(${(start / DAYS) * 100}% + 2px)`,
                          width: `calc(${((end - start) / DAYS) * 100}% - 4px)`,
                          backgroundColor: p.color,
                        }}
                      >
                        {r.label}
                      </div>
                    );
                  })}
                  {/* Ménages */}
                  {cleans.map((c) => {
                    const i = diffDays(from, c.date);
                    const color =
                      c.status === "done" ? "bg-emerald-500" : c.date < t ? "bg-red-500" : c.cleanerId ? "bg-amber-400" : "bg-orange-500";
                    return (
                      <Link
                        key={c.id}
                        href={`/menages/${c.id}`}
                        title="Voir le ménage"
                        className={`absolute bottom-1.5 grid size-5 -translate-x-1/2 place-items-center rounded-full text-white ring-2 ring-white ${color}`}
                        style={{ left: `${((i + 0.5) / DAYS) * 100}%` }}
                      >
                        <Sparkles className="size-3" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
        <li className="flex items-center gap-1.5"><span className="h-3 w-6 rounded bg-slate-400" /> Séjour</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-amber-400" /> Ménage prévu</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-orange-500" /> Sans agent</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-emerald-500" /> Terminé</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-red-500" /> En retard</li>
      </ul>
    </>
  );
}

export default function Page(props: PageProps<"/calendrier">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Calendar searchParams={props.searchParams as Promise<{ debut?: string }>} />
    </Suspense>
  );
}
