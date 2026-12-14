import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listCleanings } from "@/lib/data";
import { formatDayLong } from "@/lib/dates";
import { CleaningCard } from "@/components/cleaning-card";
import { EmptyState, PageHeader, PageSkeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Ménages" };

async function Cleanings({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  await requireAdmin();
  const { vue } = await searchParams;
  const scope = vue === "termines" ? "done" : "upcoming";
  const list = await listCleanings({ scope });

  // Regroupe par jour
  const groups = new Map<string, typeof list>();
  for (const c of list) groups.set(c.date, [...(groups.get(c.date) ?? []), c]);

  const tab = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
        active ? "bg-white text-ink shadow-xs" : "text-slate-500 hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Ménages"
        actions={
          <Link href="/menages/nouveau" className="btn-primary">
            <Plus /> Ménage ponctuel
          </Link>
        }
      />
      <div className="mb-6 inline-flex rounded-xl bg-slate-200/60 p-1">
        {tab("/menages", "À venir", scope === "upcoming")}
        {tab("/menages?vue=termines", "Terminés", scope === "done")}
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<ClipboardList />} title={scope === "done" ? "Aucun ménage terminé" : "Aucun ménage à venir"}>
          {scope === "upcoming" &&
            "Les ménages sont créés automatiquement au départ de chaque voyageur."}
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {[...groups].map(([day, items]) => (
            <section key={day}>
              <h2 className="mb-3 text-sm font-semibold text-slate-500 first-letter:uppercase">
                {formatDayLong(day)}
              </h2>
              <div className="space-y-3">
                {items.map((c) => <CleaningCard key={c.id} c={c} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default function Page(props: PageProps<"/menages">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Cleanings searchParams={props.searchParams as Promise<{ vue?: string }>} />
    </Suspense>
  );
}
