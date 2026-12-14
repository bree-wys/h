import { Suspense } from "react";
import type { Metadata } from "next";
import { PartyPopper } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listCleanings } from "@/lib/data";
import { today } from "@/lib/dates";
import { CleaningCard } from "@/components/cleaning-card";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Mes missions" };

async function Missions() {
  const user = await requireUser();
  const [upcoming, done] = await Promise.all([
    listCleanings({ scope: "upcoming", cleanerId: user.id }),
    listCleanings({ scope: "done", cleanerId: user.id }),
  ]);
  const t = today();
  const now = upcoming.filter((c) => c.date <= t);
  const later = upcoming.filter((c) => c.date > t);
  const recent = done.slice(0, 5);

  return (
    <>
      <PageHeader
        title={`Bonjour ${user.name.split(" ")[0]} 👋`}
        description={
          now.length
            ? `${now.length} ménage${now.length > 1 ? "s" : ""} à faire aujourd'hui`
            : "Rien à faire aujourd'hui"
        }
      />
      <div className="space-y-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-slate-500">Aujourd&apos;hui</h2>
          {now.length === 0 ? (
            <EmptyState icon={<PartyPopper />} title="Aucun ménage aujourd'hui">
              Vos prochaines missions apparaissent ci-dessous.
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {now.map((c) => <CleaningCard key={c.id} c={c} showCleaner={false} />)}
            </div>
          )}
        </section>
        {later.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-500">À venir</h2>
            <div className="space-y-3">
              {later.map((c) => <CleaningCard key={c.id} c={c} showCleaner={false} />)}
            </div>
          </section>
        )}
        {recent.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm font-semibold text-slate-500">Terminés récemment</h2>
            <div className="space-y-3 opacity-80">
              {recent.map((c) => <CleaningCard key={c.id} c={c} showCleaner={false} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Missions />
    </Suspense>
  );
}
