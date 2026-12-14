"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, max } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { isValidDay } from "@/lib/dates";
import { optionalStr, str, TIME_RE, type FormState } from "@/lib/forms";
import { cancelReservation, ensureCleaningFor, syncAll, syncProperty } from "@/lib/sync";
import { removePhotoFile } from "@/lib/uploads";

const { properties, checklistItems, reservations, users, cleanings, photos } = schema;

const DEFAULT_CHECKLIST = [
  "Changer les draps et les serviettes",
  "Nettoyer la salle de bain et les toilettes",
  "Nettoyer la cuisine et vider le réfrigérateur",
  "Laver et ranger la vaisselle",
  "Passer l'aspirateur et la serpillière",
  "Vider les poubelles",
  "Réapprovisionner (papier toilette, savon, café…)",
  "Vérifier les objets oubliés et les éventuels dégâts",
];

const COLORS = ["#0d9488", "#2563eb", "#9333ea", "#db2777", "#ea580c", "#65a30d", "#0891b2", "#4f46e5"];

async function readPropertyForm(fd: FormData) {
  const name = str(fd, "name", 120);
  const icalUrl = optionalStr(fd, "icalUrl", 1000);
  const checkinTime = str(fd, "checkinTime", 5) || "15:00";
  const checkoutTime = str(fd, "checkoutTime", 5) || "11:00";
  const defaultCleanerId = optionalStr(fd, "defaultCleanerId", 64);

  if (!name) return { error: "Le nom du logement est requis." } as const;
  if (icalUrl) {
    try {
      const u = new URL(icalUrl);
      if (!/^https?:$/.test(u.protocol)) throw new Error();
    } catch {
      return { error: "Le lien du calendrier doit commencer par https://" } as const;
    }
  }
  if (!TIME_RE.test(checkinTime) || !TIME_RE.test(checkoutTime)) {
    return { error: "Heures invalides (format HH:MM)." } as const;
  }
  if (defaultCleanerId) {
    const u = await db.query.users.findFirst({ where: eq(users.id, defaultCleanerId) });
    if (!u) return { error: "Agent introuvable." } as const;
  }
  return {
    values: {
      name,
      address: str(fd, "address", 300),
      icalUrl,
      accessInfo: str(fd, "accessInfo", 2000),
      notes: str(fd, "notes", 2000),
      checkinTime,
      checkoutTime,
      defaultCleanerId,
    },
  } as const;
}

export async function createProperty(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await ensureDb();
  const parsed = await readPropertyForm(fd);
  if ("error" in parsed) return { error: parsed.error };

  const count = await db.$count(properties);
  const [p] = await db
    .insert(properties)
    .values({ ...parsed.values, color: COLORS[count % COLORS.length] })
    .returning();
  await db
    .insert(checklistItems)
    .values(DEFAULT_CHECKLIST.map((label, i) => ({ propertyId: p.id, label, position: i })));

  if (p.icalUrl) await syncProperty(p.id);
  revalidatePath("/", "layout");
  redirect(`/logements/${p.id}`);
}

export async function updateProperty(id: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = await readPropertyForm(fd);
  if ("error" in parsed) return { error: parsed.error };
  await db.update(properties).set(parsed.values).where(eq(properties.id, id));
  revalidatePath("/", "layout");
  return { success: "Logement enregistré." };
}

export async function deleteProperty(id: string): Promise<void> {
  await requireAdmin();
  const cleaningIds = (
    await db.query.cleanings.findMany({ where: eq(cleanings.propertyId, id), columns: { id: true } })
  ).map((c) => c.id);
  const files = cleaningIds.length
    ? await db.query.photos.findMany({ where: inArray(photos.cleaningId, cleaningIds) })
    : [];
  // Suppressions explicites : les cascades SQLite ne sont pas garanties sur une base distante.
  await db.batch([
    db
      .delete(photos)
      .where(
        inArray(
          photos.cleaningId,
          db.select({ id: cleanings.id }).from(cleanings).where(eq(cleanings.propertyId, id)),
        ),
      ),
    db.delete(cleanings).where(eq(cleanings.propertyId, id)),
    db.delete(reservations).where(eq(reservations.propertyId, id)),
    db.delete(checklistItems).where(eq(checklistItems.propertyId, id)),
    db.delete(properties).where(eq(properties.id, id)),
  ]);
  await Promise.all(files.map((f) => removePhotoFile(f.fileName)));
  revalidatePath("/", "layout");
  redirect("/logements");
}

export async function syncPropertyAction(id: string): Promise<FormState> {
  await requireAdmin();
  const r = await syncProperty(id);
  revalidatePath("/", "layout");
  if (!r.ok) return { error: r.error ?? "Synchronisation impossible." };
  return {
    success: `Calendrier synchronisé : ${r.added} nouvelle(s), ${r.updated} modifiée(s), ${r.cancelled} annulée(s).`,
  };
}

export async function syncAllAction(): Promise<FormState> {
  await requireAdmin();
  const results = await syncAll();
  revalidatePath("/", "layout");
  if (results.length === 0) return { error: "Aucun logement n'a de lien de calendrier." };
  const failed = results.filter((r) => !r.ok).length;
  const added = results.reduce((s, r) => s + r.added, 0);
  const cancelled = results.reduce((s, r) => s + r.cancelled, 0);
  const summary = `${added} nouvelle(s) réservation(s), ${cancelled} annulée(s).`;
  return failed
    ? { error: `${failed} calendrier(s) en erreur. ${summary}` }
    : { success: `${results.length} calendrier(s) synchronisé(s) : ${summary}` };
}

// --- Liste de contrôle --------------------------------------------------------
export async function addChecklistItem(propertyId: string, fd: FormData): Promise<void> {
  await requireAdmin();
  const label = str(fd, "label", 200);
  if (!label) return;
  const [{ value }] = await db
    .select({ value: max(checklistItems.position) })
    .from(checklistItems)
    .where(eq(checklistItems.propertyId, propertyId));
  await db.insert(checklistItems).values({ propertyId, label, position: (value ?? -1) + 1 });
  revalidatePath(`/logements/${propertyId}`);
}

export async function removeChecklistItem(itemId: string): Promise<void> {
  await requireAdmin();
  const [item] = await db.delete(checklistItems).where(eq(checklistItems.id, itemId)).returning();
  if (item) revalidatePath(`/logements/${item.propertyId}`);
}

// --- Réservations manuelles ---------------------------------------------------
export async function addManualReservation(
  propertyId: string,
  _: FormState,
  fd: FormData,
): Promise<FormState> {
  await requireAdmin();
  const startDate = str(fd, "startDate", 10);
  const endDate = str(fd, "endDate", 10);
  const label = str(fd, "label", 120) || "Réservation";
  if (!isValidDay(startDate) || !isValidDay(endDate)) return { error: "Dates invalides." };
  if (endDate <= startDate) return { error: "Le départ doit être après l'arrivée." };

  const property = await db.query.properties.findFirst({ where: eq(properties.id, propertyId) });
  if (!property) return { error: "Logement introuvable." };

  const [r] = await db
    .insert(reservations)
    .values({ propertyId, uid: `manual-${crypto.randomUUID()}`, label, startDate, endDate, source: "manual" })
    .returning();
  await ensureCleaningFor(r, property.defaultCleanerId);
  revalidatePath("/", "layout");
  return { success: "Réservation ajoutée, ménage planifié le jour du départ." };
}

export async function cancelReservationAction(reservationId: string): Promise<void> {
  await requireAdmin();
  const r = await db.query.reservations.findFirst({
    where: and(eq(reservations.id, reservationId)),
  });
  if (!r) return;
  await cancelReservation(r.id);
  revalidatePath("/", "layout");
}
