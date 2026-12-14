import "server-only";
import path from "node:path";
import fs from "node:fs/promises";

/** Dossier des photos de ménage (hors de public/ : accès contrôlé par /api/photos). */
export const UPLOAD_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "data/uploads",
);

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export async function savePhoto(file: File): Promise<string> {
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new Error("Format d'image non pris en charge (JPEG, PNG ou WebP).");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Photo trop lourde (8 Mo maximum).");
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const fileName = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, fileName), Buffer.from(await file.arrayBuffer()));
  return fileName;
}

export function photoPath(fileName: string): string {
  return path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, path.basename(fileName));
}

export async function removePhotoFile(fileName: string): Promise<void> {
  await fs.rm(photoPath(fileName), { force: true });
}
