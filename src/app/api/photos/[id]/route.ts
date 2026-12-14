import { eq } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { readPhoto } from "@/lib/uploads";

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

  const file = await readPhoto(photo.fileName);
  if (!file) return new Response("Fichier manquant", { status: 404 });
  return new Response(file.body, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "private, max-age=86400",
    },
  });
}
