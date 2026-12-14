import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, lte, ne } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import type { Cleaning, Property, Reservation, User } from "@/db/schema";
import { addDays, today } from "./dates";

const { users, properties, reservations, cleanings, checklistItems, photos } = schema;

export type CleaningRow = Cleaning & {
  property: Pick<Property, "id" | "name" | "address" | "color" | "checkinTime" | "checkoutTime">;
  cleaner: Pick<User, "id" | "name"> | null;
  nextCheckin: string | null;
  alert: CleaningAlert | null;
};

export type CleaningAlert = { level: "danger" | "warning"; message: string };

export function cleaningAlert(
  c: Pick<Cleaning, "status" | "date" | "cleanerId">,
  nextCheckin: string | null,
  ref: string = today(),
): CleaningAlert | null {
  if (c.status === "done") return null;
  if (c.date < ref) return { level: "danger", message: "Ménage en retard" };
  if (!c.cleanerId) return { level: "warning", message: "Aucun agent assigné" };
  if (nextCheckin === c.date && c.date === ref)
    return { level: "warning", message: "Voyageurs attendus aujourd'hui" };
  return null;
}

/** Ajoute logement, agent, prochaine arrivée et alerte à une liste de ménages. */
async function enrich(rows: Cleaning[]): Promise<CleaningRow[]> {
  if (rows.length === 0) return [];
  const propertyIds = [...new Set(rows.map((r) => r.propertyId))];
  const cleanerIds = [...new Set(rows.map((r) => r.cleanerId).filter(Boolean))] as string[];
  const minDate = rows.reduce((m, r) => (r.date < m ? r.date : m), rows[0].date);

  const [props, cleanersList, upcoming] = await Promise.all([
    db.query.properties.findMany({ where: inArray(properties.id, propertyIds) }),
    cleanerIds.length
      ? db.query.users.findMany({
          where: inArray(users.id, cleanerIds),
          columns: { id: true, name: true },
        })
      : Promise.resolve([]),
    db.query.reservations.findMany({
      where: and(
        inArray(reservations.propertyId, propertyIds),
        eq(reservations.status, "confirmed"),
        gte(reservations.startDate, minDate),
      ),
      orderBy: asc(reservations.startDate),
    }),
  ]);
  const propById = new Map(props.map((p) => [p.id, p]));
  const cleanerById = new Map(cleanersList.map((u) => [u.id, u]));
  const ref = today();

  return rows
    .filter((r) => propById.has(r.propertyId))
    .map((r) => {
      const p = propById.get(r.propertyId)!;
      const next =
        upcoming.find((res) => res.propertyId === r.propertyId && res.startDate >= r.date)
          ?.startDate ?? null;
      return {
        ...r,
        property: {
          id: p.id,
          name: p.name,
          address: p.address,
          color: p.color,
          checkinTime: p.checkinTime,
          checkoutTime: p.checkoutTime,
        },
        cleaner: r.cleanerId ? (cleanerById.get(r.cleanerId) ?? null) : null,
        nextCheckin: next,
        alert: cleaningAlert(r, next, ref),
      };
    });
}

// ---------------------------------------------------------------------------
// Tableau de bord
// ---------------------------------------------------------------------------
export async function getDashboard() {
  await ensureDb();
  const t = today();
  const in7 = addDays(t, 7);

  const [arrivals, departures, propertyCount, late, upcomingRows, syncErrors] =
    await Promise.all([
      db.query.reservations.findMany({
        where: and(eq(reservations.startDate, t), eq(reservations.status, "confirmed")),
      }),
      db.query.reservations.findMany({
        where: and(eq(reservations.endDate, t), eq(reservations.status, "confirmed")),
      }),
      db.$count(properties),
      db.query.cleanings.findMany({
        where: and(lt(cleanings.date, t), ne(cleanings.status, "done")),
        orderBy: asc(cleanings.date),
      }),
      db.query.cleanings.findMany({
        where: and(gte(cleanings.date, t), lte(cleanings.date, in7)),
        orderBy: [asc(cleanings.date), asc(cleanings.createdAt)],
      }),
      db.query.properties.findMany({
        where: (p, { isNotNull }) => isNotNull(p.lastSyncError),
        columns: { id: true, name: true, lastSyncError: true },
      }),
    ]);

  const all = await enrich([...late, ...upcomingRows]);
  const todayCleanings = all.filter((c) => c.date === t);
  const propNames = new Map(
    (
      await db.query.properties.findMany({ columns: { id: true, name: true } })
    ).map((p) => [p.id, p.name]),
  );

  return {
    today: t,
    propertyCount,
    arrivals: arrivals.map((r) => ({ ...r, propertyName: propNames.get(r.propertyId) ?? "" })),
    departures: departures.map((r) => ({ ...r, propertyName: propNames.get(r.propertyId) ?? "" })),
    todayCleanings,
    upcoming: all.filter((c) => c.date > t),
    alerts: all.filter((c) => c.alert),
    syncErrors,
  };
}

// ---------------------------------------------------------------------------
// Logements
// ---------------------------------------------------------------------------
export async function listProperties() {
  await ensureDb();
  const t = today();
  const [props, cleanersList, current, nextRes] = await Promise.all([
    db.query.properties.findMany({ orderBy: asc(properties.name) }),
    db.query.users.findMany({ columns: { id: true, name: true } }),
    db.query.reservations.findMany({
      where: and(
        eq(reservations.status, "confirmed"),
        lte(reservations.startDate, t),
        gte(reservations.endDate, t),
      ),
    }),
    db.query.reservations.findMany({
      where: and(eq(reservations.status, "confirmed"), gte(reservations.startDate, t)),
      orderBy: asc(reservations.startDate),
    }),
  ]);
  const cleanerById = new Map(cleanersList.map((u) => [u.id, u.name]));
  return props.map((p) => {
    const occupied = current.find((r) => r.propertyId === p.id && r.startDate < t && r.endDate > t);
    return {
      ...p,
      defaultCleanerName: p.defaultCleanerId ? (cleanerById.get(p.defaultCleanerId) ?? null) : null,
      occupied: Boolean(occupied),
      nextArrival: nextRes.find((r) => r.propertyId === p.id)?.startDate ?? null,
    };
  });
}

export async function getProperty(id: string) {
  await ensureDb();
  const property = await db.query.properties.findFirst({ where: eq(properties.id, id) });
  if (!property) return null;
  const from = addDays(today(), -30);
  const [items, resList, cleaningRows] = await Promise.all([
    db.query.checklistItems.findMany({
      where: eq(checklistItems.propertyId, id),
      orderBy: [asc(checklistItems.position), asc(checklistItems.label)],
    }),
    db.query.reservations.findMany({
      where: and(eq(reservations.propertyId, id), gte(reservations.endDate, from)),
      orderBy: asc(reservations.startDate),
    }),
    db.query.cleanings.findMany({
      where: and(eq(cleanings.propertyId, id), gte(cleanings.date, today())),
      orderBy: asc(cleanings.date),
      limit: 10,
    }),
  ]);
  return {
    property,
    checklist: items,
    reservations: resList,
    cleanings: await enrich(cleaningRows),
  };
}

// ---------------------------------------------------------------------------
// Ménages
// ---------------------------------------------------------------------------
export async function listCleanings(opts: {
  scope: "upcoming" | "done";
  cleanerId?: string;
}) {
  await ensureDb();
  const t = today();
  const byCleaner = opts.cleanerId ? eq(cleanings.cleanerId, opts.cleanerId) : undefined;
  const rows =
    opts.scope === "upcoming"
      ? await db.query.cleanings.findMany({
          where: and(ne(cleanings.status, "done"), byCleaner),
          orderBy: [asc(cleanings.date), asc(cleanings.createdAt)],
        })
      : await db.query.cleanings.findMany({
          where: and(eq(cleanings.status, "done"), byCleaner),
          orderBy: [desc(cleanings.date)],
          limit: 50,
        });
  // Les ménages à venir trop lointains (> 60 jours) encombrent la liste.
  const limited =
    opts.scope === "upcoming" ? rows.filter((r) => r.date <= addDays(t, 60)) : rows;
  return enrich(limited);
}

export async function getCleaning(id: string) {
  await ensureDb();
  const row = await db.query.cleanings.findFirst({ where: eq(cleanings.id, id) });
  if (!row) return null;
  const [enriched] = await enrich([row]);
  const [property, items, photoList, reservation] = await Promise.all([
    db.query.properties.findFirst({ where: eq(properties.id, row.propertyId) }),
    db.query.checklistItems.findMany({
      where: eq(checklistItems.propertyId, row.propertyId),
      orderBy: [asc(checklistItems.position), asc(checklistItems.label)],
    }),
    db.query.photos.findMany({
      where: eq(photos.cleaningId, id),
      orderBy: asc(photos.createdAt),
    }),
    row.reservationId
      ? db.query.reservations.findFirst({ where: eq(reservations.id, row.reservationId) })
      : Promise.resolve(undefined),
  ]);
  return {
    cleaning: enriched,
    property: property!,
    checklist: items,
    photos: photoList,
    reservation: reservation ?? null,
  };
}

// ---------------------------------------------------------------------------
// Équipe
// ---------------------------------------------------------------------------
export async function listCleaners(includeInactive = false) {
  await ensureDb();
  return db.query.users.findMany({
    where: and(
      eq(users.role, "cleaner"),
      includeInactive ? undefined : eq(users.active, true),
    ),
    columns: { id: true, name: true, email: true, phone: true, active: true },
    orderBy: asc(users.name),
  });
}

export async function listTeam() {
  await ensureDb();
  const t = today();
  const [members, upcoming] = await Promise.all([
    db.query.users.findMany({
      columns: { passwordHash: false },
      orderBy: [asc(users.role), asc(users.name)],
    }),
    db.query.cleanings.findMany({
      where: and(gte(cleanings.date, t), ne(cleanings.status, "done")),
      columns: { cleanerId: true },
    }),
  ]);
  return members.map((m) => ({
    ...m,
    upcomingCount: upcoming.filter((c) => c.cleanerId === m.id).length,
  }));
}

// ---------------------------------------------------------------------------
// Calendrier
// ---------------------------------------------------------------------------
export async function getCalendar(from: string, days: number) {
  await ensureDb();
  const to = addDays(from, days - 1);
  const [props, resList, cleaningRows] = await Promise.all([
    db.query.properties.findMany({
      orderBy: asc(properties.name),
      columns: { id: true, name: true, color: true },
    }),
    db.query.reservations.findMany({
      where: and(
        eq(reservations.status, "confirmed"),
        lte(reservations.startDate, to),
        gte(reservations.endDate, from),
      ),
    }),
    db.query.cleanings.findMany({
      where: and(gte(cleanings.date, from), lte(cleanings.date, to)),
      columns: { id: true, propertyId: true, date: true, status: true, cleanerId: true },
    }),
  ]);
  return { from, to, days, properties: props, reservations: resList as Reservation[], cleanings: cleaningRows };
}
