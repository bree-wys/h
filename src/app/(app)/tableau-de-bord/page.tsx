import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  ClipboardList,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getDashboard } from "@/lib/data";
import { formatDayLong } from "@/lib/dates";
import { syncAllAction } from "@/app/actions/properties";
import { syncStale } from "@/lib/sync";
import { CleaningCard } from "@/components/cleaning-card";
import { ActionForm, SubmitButton } from "@/components/forms";
import { EmptyState, PageHeader, PageSkeleton, Section, Stat } from "@/components/ui";

export const metadata: Metadata = { title: "Tableau de bord" };

async function Dashboard() {
  const user = await requireAdmin();
  // Relit en arrière-plan les calendriers Airbnb vieux de plus de 30 min.
  after(() => syncStale(30));
  const d = await getDashboard();

  if (d.propertyCount === 0) {
    return (
      <>
        <PageHeader title={`Bonjour ${user.name.split(" ")[0]} 👋`} description="Commençons par ajouter votre premier logement." />
        <EmptyState icon={<Building2 />} title="Aucun logement pour l'instant">
          <p>Ajoutez un logement et collez son lien de calendrier Airbnb : les réservations et les ménages apparaîtront automatiquement.</p>
          <Link href="/logements/nouveau" className="btn-primary mt-4">
            <Plus /> Ajouter un logement
          </Link>
        </EmptyState>
      </>
    );
  }

  const done = d.todayCleanings.filter((c) => c.status === "done").length;

  return (
    <>
      <PageHeader
        title={`Bonjour ${user.name.split(" ")[0]} 👋`}
        description={<span className="inline-block first-letter:uppercase">{formatDayLong(d.today)}</span>}
        actions={
          <ActionForm action={syncAllAction} className="flex flex-col items-end gap-2">
            <SubmitButton className="btn-secondary" pendingLabel="Synchronisation…">
              <RefreshCw /> Synchroniser Airbnb
            </SubmitButton>
          </ActionForm>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Arrivées aujourd'hui" value={d.arrivals.length} icon={<LogIn />} tone="blue" href="/calendrier" />
        <Stat label="Départs aujourd'hui" value={d.departures.length} icon={<LogOut />} tone="amber" href="/calendrier" />
        <Stat label="Ménages terminés" value={`${done}/${d.todayCleanings.length}`} icon={<Sparkles />} href="/menages" />
        <Stat label="Alertes" value={d.alerts.length} icon={<AlertTriangle />} tone={d.alerts.length ? "red" : "brand"} />
      </div>

      {(d.alerts.length > 0 || d.syncErrors.length > 0) && (
        <Section
          className="mt-6 border-red-200 bg-red-50/40"
          title={<span className="flex items-center gap-2 text-red-700"><AlertTriangle className="size-5" /> À traiter en priorité</span>}
        >
          <div className="space-y-3">
            {d.syncErrors.map((p) => (
              <Link
                key={p.id}
                href={`/logements/${p.id}`}
                className="block rounded-xl border border-red-200 bg-white p-4 text-sm hover:shadow-sm"
              >
                <span className="font-semibold text-ink">{p.name}</span> : le calendrier Airbnb n&apos;a pas pu être lu ({p.lastSyncError}).
              </Link>
            ))}
            {d.alerts.map((c) => (
              <CleaningCard key={c.id} c={c} />
            ))}
          </div>
        </Section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Section
          className="lg:col-span-2"
          title="Ménages du jour"
          actions={<Link href="/menages/nouveau" className="btn-ghost -mr-2"><Plus /> Ajouter</Link>}
        >
          {d.todayCleanings.length === 0 ? (
            <EmptyState icon={<ClipboardList />} title="Aucun ménage aujourd'hui">
              Profitez-en pour vérifier les prochains jours.
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {d.todayCleanings.map((c) => (
                <CleaningCard key={c.id} c={c} />
              ))}
            </div>
          )}
        </Section>

        <Section title="Mouvements du jour">
          <MovementList title="Arrivées" icon={<LogIn />} items={d.arrivals} empty="Aucune arrivée" />
          <div className="my-4 border-t border-slate-100" />
          <MovementList title="Départs" icon={<LogOut />} items={d.departures} empty="Aucun départ" />
        </Section>
      </div>

      <Section className="mt-6" title="7 prochains jours">
        {d.upcoming.length === 0 ? (
          <EmptyState icon={<CalendarCheck />} title="Rien de prévu">
            Aucun ménage dans les 7 prochains jours.
          </EmptyState>
        ) : (
          <div className="space-y-3">
            {d.upcoming.map((c) => (
              <CleaningCard key={c.id} c={c} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

function MovementList({
  title,
  icon,
  items,
  empty,
}: {
  title: string;
  icon: React.ReactNode;
  items: { id: string; propertyId: string; propertyName: string; label: string }[];
  empty: string;
}) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 [&_svg]:size-4">
        {icon} {title}
      </p>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400">{empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((r) => (
            <li key={r.id}>
              <Link href={`/logements/${r.propertyId}`} className="block rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                <span className="font-medium text-ink">{r.propertyName}</span>
                <span className="block text-xs text-slate-500">{r.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
