import Link from "next/link";
import { ChevronRight, LogIn, UserRound } from "lucide-react";
import type { CleaningRow } from "@/lib/data";
import { relativeDay } from "@/lib/dates";
import { AlertBadge, PropertyDot, StatusBadge } from "./ui";

/** Ligne de ménage cliquable, utilisée dans les listes. */
export function CleaningCard({
  c,
  showCleaner = true,
}: {
  c: CleaningRow;
  showCleaner?: boolean;
}) {
  return (
    <Link
      href={`/menages/${c.id}`}
      className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-200 hover:shadow-sm"
    >
      <div className="w-16 shrink-0 text-center sm:w-20">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {relativeDay(c.date)}
        </p>
        <p className="mt-0.5 text-sm font-medium text-ink">dès {c.property.checkoutTime}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate font-semibold text-ink">
          <PropertyDot color={c.property.color} />
          {c.property.name}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-500 [&_svg]:size-3.5">
          <StatusBadge status={c.status} />
          {c.alert && <AlertBadge {...c.alert} />}
          {showCleaner && (
            <span className="inline-flex items-center gap-1">
              <UserRound />
              {c.cleaner?.name ?? "Non assigné"}
            </span>
          )}
          {c.nextCheckin && (
            <span className="inline-flex items-center gap-1">
              <LogIn />
              Arrivée {relativeDay(c.nextCheckin).toLowerCase()} à {c.property.checkinTime}
            </span>
          )}
        </div>
      </div>
      <ChevronRight className="size-5 shrink-0 text-slate-300 transition group-hover:text-brand-600" />
    </Link>
  );
}
