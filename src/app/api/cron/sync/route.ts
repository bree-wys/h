import { syncAll } from "@/lib/sync";

/**
 * Synchronisation automatique de tous les calendriers.
 * À appeler régulièrement (ex. toutes les 30 min) par un planificateur
 * avec l'en-tête : Authorization: Bearer <CRON_SECRET>
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }
  const results = await syncAll();
  return Response.json({ ok: true, results });
}
