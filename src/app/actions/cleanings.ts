"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import { requireAdmin, requireUser, type CurrentUser } from "@/lib/auth";
import { isValidDay } from "@/lib/dates";
import { optionalStr, str, type FormState } from "@/lib/forms";
import { removePhotoFile, savePhoto } from "@/lib/uploads";

const { cleanings, photos, users, properties } = schema;

/** Charge un ménage si l'utilisateur y a droit (admin, ou agent assigné). */
async function loadForUser(id: string, user: CurrentUser) {
  await ensureDb();
  const c = await db.query.cleanings.findFirst({ where: eq(cleanings.id, id) });
  if (!c) throw new Error("Ménage introuvable");
  if (user.role !== "admin" && c.cleanerId !== user.id) throw new Error("Accès refusé");
  return c;
}

function refresh(id: string) {
  revalidatePath(`/menages/${id}`);
  revalidatePath("/", "layout");
}

// --- Administration -----------------------------------------------------------
export async function assignCleaner(id: string, fd: FormData): Promise<void> {
  await requireAdmin();
  const cleanerId = optionalStr(fd, "cleanerId", 64);
  if (cleanerId) {
    const u = await db.query.users.findFirst({ where: eq(users.id, cleanerId) });
    if (!u) return;
  }
  await db.update(cleanings).set({ cleanerId }).where(eq(cleanings.id, id));
  refresh(id);
}

export async function createCleaning(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await ensureDb();
  const propertyId = str(fd, "propertyId", 64);
  const date = str(fd, "date", 10);
  const cleanerId = optionalStr(fd, "cleanerId", 64);
  if (!isValidDay(date)) return { error: "Date invalide." };
  const property = await db.query.properties.findFirst({ where: eq(properties.id, propertyId) });
  if (!property) return { error: "Choisissez un logement." };
  const [c] = await db
    .insert(cleanings)
    .values({
      propertyId,
      date,
      cleanerId: cleanerId ?? property.defaultCleanerId,
      notes: str(fd, "notes", 2000),
    })
    .returning();
  revalidatePath("/", "layout");
  redirect(`/menages/${c.id}`);
}

export async function deleteCleaning(id: string): Promise<void> {
  await requireAdmin();
  const list = await db.query.photos.findMany({ where: eq(photos.cleaningId, id) });
  await db.batch([
    db.delete(photos).where(eq(photos.cleaningId, id)),
    db.delete(cleanings).where(eq(cleanings.id, id)),
  ]);
  await Promise.all(list.map((p) => removePhotoFile(p.fileName)));
  revalidatePath("/", "layout");
  redirect("/menages");
}

// --- Agent de ménage (ou admin) ----------------------------------------------
export async function startCleaning(id: string): Promise<void> {
  const user = await requireUser();
  const c = await loadForUser(id, user);
  if (c.status === "todo") {
    await db
      .update(cleanings)
      .set({ status: "in_progress", startedAt: new Date() })
      .where(eq(cleanings.id, id));
  }
  refresh(id);
}

export async function toggleCheck(id: string, itemId: string): Promise<void> {
  const user = await requireUser();
  const c = await loadForUser(id, user);
  const set = new Set(c.checkedItems);
  if (set.has(itemId)) set.delete(itemId);
  else set.add(itemId);
  await db
    .update(cleanings)
    .set({
      checkedItems: [...set],
      status: c.status === "todo" ? "in_progress" : c.status,
      startedAt: c.startedAt ?? new Date(),
    })
    .where(eq(cleanings.id, id));
  refresh(id);
}

export async function finishCleaning(id: string): Promise<void> {
  const user = await requireUser();
  await loadForUser(id, user);
  await db
    .update(cleanings)
    .set({ status: "done", completedAt: new Date() })
    .where(eq(cleanings.id, id));
  refresh(id);
}

export async function reopenCleaning(id: string): Promise<void> {
  const user = await requireUser();
  await loadForUser(id, user);
  await db
    .update(cleanings)
    .set({ status: "in_progress", completedAt: null })
    .where(eq(cleanings.id, id));
  refresh(id);
}

export async function saveNotes(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  await loadForUser(id, user);
  await db
    .update(cleanings)
    .set({ notes: str(fd, "notes", 2000) })
    .where(eq(cleanings.id, id));
  refresh(id);
  return { success: "Note enregistrée." };
}

export async function uploadPhotos(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  await loadForUser(id, user);
  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Choisissez au moins une photo." };
  try {
    for (const file of files.slice(0, 10)) {
      const fileName = await savePhoto(file);
      await db.insert(photos).values({ cleaningId: id, fileName, uploadedBy: user.id });
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Envoi impossible." };
  }
  refresh(id);
  return { success: `${Math.min(files.length, 10)} photo(s) ajoutée(s).` };
}

export async function deletePhoto(photoId: string): Promise<void> {
  const user = await requireUser();
  const p = await db.query.photos.findFirst({ where: eq(photos.id, photoId) });
  if (!p) return;
  await loadForUser(p.cleaningId, user);
  await db.delete(photos).where(eq(photos.id, photoId));
  await removePhotoFile(p.fileName);
  refresh(p.cleaningId);
}
