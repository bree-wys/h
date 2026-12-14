/**
 * Lecture minimale des calendriers iCal (.ics) exportés par Airbnb, Booking, Vrbo…
 * Seuls les événements de réservation sont conservés : les périodes bloquées
 * (« Not available », « Blocked ») ne génèrent pas de ménage.
 */

export type IcalEvent = {
  uid: string;
  start: string; // AAAA-MM-JJ (arrivée)
  end: string; // AAAA-MM-JJ (départ)
  summary: string;
  description: string;
};

/** Déplie les lignes repliées (RFC 5545 §3.1). */
function unfold(text: string): string[] {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function unescapeText(v: string): string {
  return v
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

/** Convertit 20261215 ou 20261215T110000Z en 2026-12-15. */
function toDay(value: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(value.trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

const BLOCKED = /not available|blocked|indisponible|bloqu|closed/i;

export function parseIcal(text: string): IcalEvent[] {
  const events: IcalEvent[] = [];
  let current: Record<string, string> | null = null;

  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current) {
        const start = toDay(current.DTSTART ?? "");
        const end = toDay(current.DTEND ?? "") ?? start;
        const summary = unescapeText(current.SUMMARY ?? "");
        if (current.UID && start && end && end >= start && !BLOCKED.test(summary)) {
          events.push({
            uid: current.UID,
            start,
            end,
            summary,
            description: unescapeText(current.DESCRIPTION ?? ""),
          });
        }
      }
      current = null;
      continue;
    }
    if (!current) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const name = line.slice(0, colon).split(";")[0].toUpperCase();
    current[name] = line.slice(colon + 1);
  }
  return events;
}

/** Libellé lisible : code de réservation Airbnb si présent. */
export function eventLabel(e: IcalEvent): string {
  const code = /details\/([A-Z0-9]{6,})/i.exec(e.description)?.[1];
  if (code) return `Réservation ${code}`;
  if (e.summary && !/^reserved$/i.test(e.summary)) return e.summary.slice(0, 80);
  return "Réservation";
}

export async function fetchIcal(url: string): Promise<IcalEvent[]> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Lien de calendrier invalide");
  }
  const res = await fetch(parsed, {
    signal: AbortSignal.timeout(15_000),
    headers: { Accept: "text/calendar" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Le calendrier a répondu ${res.status}`);
  const text = await res.text();
  if (!text.includes("BEGIN:VCALENDAR")) {
    throw new Error("Ce lien ne renvoie pas un calendrier iCal");
  }
  return parseIcal(text);
}
