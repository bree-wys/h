import "server-only";
import { and, eq, gte, inArray, isNull, lt, or } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import type { Reservation } from "@/db/schema";
import { eventLabel, fetchIcal } from "./ical";
import { today } from "./dates";
import { removePhotoFile } from "./uploads";

const { properties, reservations, cleanings, photos } = schema;

/**
 * Garantit qu'un ménage existe le jour du départ d'une réservation confirmée.
 * Si les dates ont changé et que le ménage n'a pas commencé, il est déplacé.
 */
export async function ensureCleaningFor(
  reservation: Pick<Reservation, "id" | "propertyId" | "endDate">,
  defaultCleanerId: string | null,
): Promise<void> {
  const existing = await db.query.cleanings.findFirst({
    where: eq(cleanings.reservationId, reservation.id),
  });
  if (!existing) {
    await db
      .insert(cleanings)
      .values({
        propertyId: reservation.propertyId,
        reservationId: reservation.id,
        date: reservation.endDate,
        cleanerId: defaultCleanerId,
      })
      .onConflictDoNothing(); // une synchro simultanée l'a peut-être déjà créé
  } else if (existing.status === "todo" && existing.date !== reservation.endDate) {
    await db
      .update(cleanings)
      .set({ date: reservation.endDate })
      .where(eq(cleanings.id, existing.id));
  }
}

/** Annule une réservation et supprime son ménage s'il n'a pas commencé. */
export async function cancelReservation(reservationId: string): Promise<void> {
  await db
    .update(reservations)
    .set({ status: "cancelled" })
    .where(eq(reservations.id, reservationId));
  const pending = await db.query.cleanings.findMany({
    where: and(eq(cleanings.reservationId, reservationId), eq(cleanings.status, "todo")),
    columns: { id: true },
  });
  if (pending.length === 0) return;
  const ids = pending.map((c) => c.id);
  const files = await db.query.photos.findMany({ where: inArray(photos.cleaningId, ids) });
  await db.batch([
    db.delete(photos).where(inArray(photos.cleaningId, ids)),
    db.delete(cleanings).where(inArray(cleanings.id, ids)),
  ]);
  await Promise.all(files.map((f) => removePhotoFile(f.fileName)));
}

export type SyncResult = {
  propertyId: string;
  ok: boolean;
  added: number;
  updated: number;
  cancelled: number;
  error?: string;
};

export async function syncProperty(propertyId: string): Promise<SyncResult> {
  await ensureDb();
  const result: SyncResult = { propertyId, ok: false, added: 0, updated: 0, cancelled: 0 };
  const property = await db.query.properties.findFirst({
    where: eq(properties.id, propertyId),
  });
  if (!property?.icalUrl) {
    return { ...result, error: "Aucun lien de calendrier pour ce logement" };
  }

  try {
    const events = await fetchIcal(property.icalUrl);
    const seen = new Set<string>();

    for (const e of events) {
      seen.add(e.uid);
      const existing = await db.query.reservations.findFirst({
        where: and(eq(reservations.propertyId, propertyId), eq(reservations.uid, e.uid)),
      });
      let row: Reservation | undefined;
      if (!existing) {
        [row] = await db
          .insert(reservations)
          .values({
            propertyId,
            uid: e.uid,
            label: eventLabel(e),
            startDate: e.start,
            endDate: e.end,
            source: "ical",
          })
          .onConflictDoNothing()
          .returning();
        if (row) result.added++;
      } else {
        const changed =
          existing.startDate !== e.start ||
          existing.endDate !== e.end ||
          existing.status !== "confirmed";
        [row] = await db
          .update(reservations)
          .set({ startDate: e.start, endDate: e.end, label: eventLabel(e), status: "confirmed" })
          .where(eq(reservations.id, existing.id))
          .returning();
        if (changed) result.updated++;
      }
      if (row && row.endDate >= today()) {
        await ensureCleaningFor(row, property.defaultCleanerId);
      }
    }

    // Réservations futures disparues du calendrier : annulées par le voyageur ou l'hôte.
    const upcoming = await db.query.reservations.findMany({
      where: and(
        eq(reservations.propertyId, propertyId),
        eq(reservations.source, "ical"),
        eq(reservations.status, "confirmed"),
        gte(reservations.endDate, today()),
      ),
    });
    for (const r of upcoming) {
      if (!seen.has(r.uid)) {
        await cancelReservation(r.id);
        result.cancelled++;
      }
    }

    await db
      .update(properties)
      .set({ lastSyncedAt: new Date(), lastSyncError: null })
      .where(eq(properties.id, propertyId));
    return { ...result, ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    await db
      .update(properties)
      .set({ lastSyncedAt: new Date(), lastSyncError: message })
      .where(eq(properties.id, propertyId));
    return { ...result, error: message };
  }
}

export async function syncAll(): Promise<SyncResult[]> {
  await ensureDb();
  const list = await db.query.properties.findMany({ columns: { id: true, icalUrl: true } });
  const ids = list.filter((p) => p.icalUrl).map((p) => p.id);
  const results: SyncResult[] = [];
  for (const id of ids) results.push(await syncProperty(id));
  return results;
}

/**
 * Synchronise les logements dont le calendrier n'a pas été lu depuis `maxAgeMinutes`.
 * Appelé en arrière-plan à l'ouverture du tableau de bord.
 */
export async function syncStale(maxAgeMinutes = 30): Promise<void> {
  await ensureDb();
  const limit = new Date(Date.now() - maxAgeMinutes * 60_000);
  const stale = await db.query.properties.findMany({
    where: or(isNull(properties.lastSyncedAt), lt(properties.lastSyncedAt, limit)),
    columns: { id: true, icalUrl: true },
  });
  for (const p of stale) if (p.icalUrl) await syncProperty(p.id);
}
