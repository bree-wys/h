import fs from "node:fs/promises";
import { eq } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { photoPath } from "@/lib/uploads";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorisé", { status: 401 });
  await ensureDb();
  const { id } = await ctx.params;
  const photo = await db.query.photos.findFirst({ where: eq(schema.photos.id, id) });
  if (!photo) return new Response("Introuvable", { status: 404 });

  if (user.role !== "admin") {
    const c = await db.query.cleanings.findFirst({
      where: eq(schema.cleanings.id, photo.cleaningId),
      columns: { cleanerId: true },
    });
    if (c?.cleanerId !== user.id) return new Response("Accès refusé", { status: 403 });
  }

  try {
    const data = await fs.readFile(photoPath(photo.fileName));
    const ext = photo.fileName.split(".").pop() ?? "jpg";
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch {
    return new Response("Fichier manquant", { status: 404 });
  }
}
