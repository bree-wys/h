"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, ensureDb, schema } from "@/db";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { EMAIL_RE, optionalStr, str, type FormState } from "@/lib/forms";

const { users } = schema;

export async function createMember(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  await ensureDb();
  const name = str(fd, "name", 100);
  const email = str(fd, "email", 200).toLowerCase();
  const password = str(fd, "password", 200);
  const role = str(fd, "role", 10) === "admin" ? "admin" : "cleaner";
  if (!name) return { error: "Le nom est requis." };
  if (!EMAIL_RE.test(email)) return { error: "Adresse email invalide." };
  if (password.length < 8) return { error: "Mot de passe : 8 caractères minimum." };
  const exists = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (exists) return { error: "Un compte existe déjà avec cet email." };

  await db.insert(users).values({
    name,
    email,
    phone: optionalStr(fd, "phone", 40),
    role,
    passwordHash: await hashPassword(password),
  });
  revalidatePath("/equipe");
  return {
    success: `Compte créé. Communiquez à ${name} son email (${email}) et son mot de passe.`,
  };
}

export async function toggleMemberActive(userId: string): Promise<void> {
  const me = await requireAdmin();
  if (userId === me.id) return; // on ne se désactive pas soi-même
  const u = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!u) return;
  await db.update(users).set({ active: !u.active }).where(eq(users.id, userId));
  revalidatePath("/equipe");
}

export async function resetMemberPassword(
  userId: string,
  _: FormState,
  fd: FormData,
): Promise<FormState> {
  await requireAdmin();
  const password = str(fd, "password", 200);
  if (password.length < 8) return { error: "8 caractères minimum." };
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(password) })
    .where(eq(users.id, userId));
  return { success: "Mot de passe modifié." };
}
