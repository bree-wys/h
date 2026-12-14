"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import { hashPassword, hasAnyUser, requireUser, verifyPassword } from "@/lib/auth";
import { createSession, deleteSession } from "@/lib/session";
import { EMAIL_RE, str, type FormState } from "@/lib/forms";

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  await ensureDb();
  const email = str(fd, "email", 200).toLowerCase();
  const password = str(fd, "password", 200);
  if (!email || !password) return { error: "Email et mot de passe requis." };

  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok) return { error: "Email ou mot de passe incorrect." };
  if (!user.active) return { error: "Ce compte est désactivé. Contactez l'administrateur." };

  await createSession(user.id);
  redirect(user.role === "admin" ? "/tableau-de-bord" : "/missions");
}

/** Création du tout premier compte (administrateur). Refusée dès qu'un compte existe. */
export async function setupAdmin(_: FormState, fd: FormData): Promise<FormState> {
  if (await hasAnyUser()) return { error: "L'application est déjà configurée." };
  const name = str(fd, "name", 100);
  const email = str(fd, "email", 200).toLowerCase();
  const password = str(fd, "password", 200);
  if (!name) return { error: "Votre nom est requis." };
  if (!EMAIL_RE.test(email)) return { error: "Adresse email invalide." };
  if (password.length < 8) return { error: "Mot de passe : 8 caractères minimum." };

  const [user] = await db
    .insert(schema.users)
    .values({ name, email, role: "admin", passwordHash: await hashPassword(password) })
    .returning();
  await createSession(user.id);
  redirect("/tableau-de-bord");
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/connexion");
}

export async function changeOwnPassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const current = str(fd, "current", 200);
  const next = str(fd, "next", 200);
  if (next.length < 8) return { error: "Nouveau mot de passe : 8 caractères minimum." };
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, me.id) });
  if (!user || !(await verifyPassword(current, user.passwordHash))) {
    return { error: "Mot de passe actuel incorrect." };
  }
  await db
    .update(schema.users)
    .set({ passwordHash: await hashPassword(next) })
    .where(eq(schema.users.id, me.id));
  return { success: "Mot de passe modifié." };
}
