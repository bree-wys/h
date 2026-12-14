/** Utilitaires de dates. Les dates « jour » sont des chaînes AAAA-MM-JJ. */

export const TIMEZONE = process.env.APP_TIMEZONE ?? "Africa/Douala";

/** Date du jour (AAAA-MM-JJ) dans le fuseau de l'application. */
export function today(): string {
  return toDay(new Date());
}

export function toDay(d: Date): string {
  // en-CA donne directement le format AAAA-MM-JJ
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + n));
  return date.toISOString().slice(0, 10);
}

export function diffDays(from: string, to: string): number {
  const a = Date.parse(from + "T00:00:00Z");
  const b = Date.parse(to + "T00:00:00Z");
  return Math.round((b - a) / 86_400_000);
}

export function isValidDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...opts });

/** « lundi 14 décembre » */
export function formatDayLong(day: string): string {
  return fmt({ weekday: "long", day: "numeric", month: "long" }).format(
    new Date(day + "T00:00:00Z"),
  );
}

/** « lun. 14 déc. » */
export function formatDayShort(day: string): string {
  return fmt({ weekday: "short", day: "numeric", month: "short" }).format(
    new Date(day + "T00:00:00Z"),
  );
}

/** « Aujourd'hui », « Demain », ou la date courte. */
export function relativeDay(day: string, ref: string = today()): string {
  const n = diffDays(ref, day);
  if (n === 0) return "Aujourd'hui";
  if (n === 1) return "Demain";
  if (n === -1) return "Hier";
  return formatDayShort(day);
}

export function formatDateTime(d: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
