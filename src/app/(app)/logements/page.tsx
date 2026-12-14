import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CalendarClock, Link2Off, MapPin, Plus, UserRound } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listProperties } from "@/lib/data";
import { relativeDay } from "@/lib/dates";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Logements" };

async function Properties() {
  await requireAdmin();
  const list = await listProperties();

  return (
    <>
      <PageHeader
        title="Logements"
        description={`${list.length} logement${list.length > 1 ? "s" : ""}`}
        actions={
          <Link href="/logements/nouveau" className="btn-primary">
            <Plus /> Ajouter
          </Link>
        }
      />
      {list.length === 0 ? (
        <EmptyState icon={<Building2 />} title="Aucun logement">
          Ajoutez votre premier logement pour commencer.
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <Link
              key={p.id}
              href={`/logements/${p.id}`}
              className="card group overflow-hidden transition hover:shadow-md"
            >
              <div className="h-2" style={{ backgroundColor: p.color }} />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-ink group-hover:text-brand-700">{p.name}</h2>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      p.occupied ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {p.occupied ? "Occupé" : "Libre"}
                  </span>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm text-slate-500 [&_svg]:size-4 [&_svg]:shrink-0">
                  {p.address && (
                    <li className="flex items-center gap-2 truncate"><MapPin /> {p.address}</li>
                  )}
                  <li className="flex items-center gap-2">
                    <CalendarClock />
                    {p.nextArrival ? `Prochaine arrivée : ${relativeDay(p.nextArrival).toLowerCase()}` : "Aucune arrivée prévue"}
                  </li>
                  <li className="flex items-center gap-2">
                    <UserRound /> {p.defaultCleanerName ?? "Pas d'agent habituel"}
                  </li>
                  {!p.icalUrl && (
                    <li className="flex items-center gap-2 text-amber-600"><Link2Off /> Calendrier Airbnb non relié</li>
                  )}
                  {p.lastSyncError && (
                    <li className="flex items-center gap-2 text-red-600"><Link2Off /> Erreur de synchronisation</li>
                  )}
                </ul>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Properties />
    </Suspense>
  );
}
