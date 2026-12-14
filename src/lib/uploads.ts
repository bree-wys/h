import "server-only";
import path from "node:path";
import fs from "node:fs/promises";
import { del, get, put } from "@vercel/blob";

/**
 * Stockage des photos de ménage :
 * - en production (BLOB_READ_WRITE_TOKEN présent) : Vercel Blob, en accès privé ;
 * - en local : dossier data/uploads.
 * Dans les deux cas, les photos ne sont servies que par /api/photos/[id], après contrôle d'accès.
 * Les photos Blob sont enregistrées en base avec le préfixe « blob: ».
 */
const UPLOAD_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "data/uploads",
);
const BLOB_PREFIX = "blob:";
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);
const EXT_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

function localPath(fileName: string): string {
  return path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, path.basename(fileName));
}

/** Enregistre la photo et renvoie la référence à stocker en base. */
export async function savePhoto(file: File): Promise<string> {
  const ext = TYPES.get(file.type);
  if (!ext) throw new Error("Format d'image non pris en charge (JPEG, PNG ou WebP).");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Photo trop lourde (4 Mo maximum).");
  const name = `${crypto.randomUUID()}.${ext}`;

  if (blobEnabled()) {
    const blob = await put(`photos/${name}`, file, {
      access: "private",
      contentType: file.type,
      addRandomSuffix: false,
    });
    return BLOB_PREFIX + blob.pathname;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(localPath(name), Buffer.from(await file.arrayBuffer()));
  return name;
}

export async function readPhoto(
  ref: string,
): Promise<{ body: BodyInit; contentType: string } | null> {
  const ext = ref.split(".").pop() ?? "jpg";
  const contentType = EXT_TYPES[ext] ?? "application/octet-stream";
  if (ref.startsWith(BLOB_PREFIX)) {
    const res = await get(ref.slice(BLOB_PREFIX.length), { access: "private" });
    return res?.stream ? { body: res.stream, contentType } : null;
  }
  try {
    return { body: new Uint8Array(await fs.readFile(localPath(ref))), contentType };
  } catch {
    return null;
  }
}

export async function removePhotoFile(ref: string): Promise<void> {
  try {
    if (ref.startsWith(BLOB_PREFIX)) await del(ref.slice(BLOB_PREFIX.length));
    else await fs.rm(localPath(ref), { force: true });
  } catch {
    // Un fichier déjà absent ne doit pas bloquer la suppression en base.
  }
}
