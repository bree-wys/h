import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Loader } from "lucide-react";
import type { Cleaning } from "@/db/schema";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="mb-2 inline-block text-sm font-medium text-slate-500 hover:text-brand-700"
          >
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Section({
  title,
  actions,
  children,
  className = "",
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 px-6 py-12 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600 [&_svg]:size-6">
        {icon}
      </div>
      <p className="font-semibold text-ink">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-slate-500">{children}</div>}
    </div>
  );
}

const STATUS: Record<
  Cleaning["status"],
  { label: string; className: string; icon: ReactNode }
> = {
  todo: { label: "À faire", className: "bg-slate-100 text-slate-700", icon: <Clock /> },
  in_progress: { label: "En cours", className: "bg-amber-100 text-amber-800", icon: <Loader /> },
  done: { label: "Terminé", className: "bg-emerald-100 text-emerald-800", icon: <CheckCircle2 /> },
};

export function StatusBadge({ status }: { status: Cleaning["status"] }) {
  const s = STATUS[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold [&_svg]:size-3.5 ${s.className}`}
    >
      {s.icon}
      {s.label}
    </span>
  );
}

export function AlertBadge({ level, message }: { level: "danger" | "warning"; message: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold [&_svg]:size-3.5 ${
        level === "danger" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
      }`}
    >
      <AlertTriangle />
      {message}
    </span>
  );
}

export function Stat({
  label,
  value,
  icon,
  tone = "brand",
  href,
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  tone?: "brand" | "blue" | "amber" | "red";
  href?: string;
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
  };
  const content = (
    <div className="card flex items-center gap-4 p-4 transition hover:shadow-sm sm:p-5">
      <div className={`grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-5 ${tones[tone]}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold leading-none text-ink">{value}</p>
        <p className="mt-1 text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Chargement">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function PropertyDot({ color }: { color: string }) {
  return (
    <span
      className="inline-block size-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
      aria-hidden="true"
    />
  );
}
