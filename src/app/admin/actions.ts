"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { getDummyHash, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";

export type LoginState = { error?: string; email?: string };

/** Only same-site admin paths, so ?next= can't send anyone elsewhere. */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/admin") &&
    !next.startsWith("/admin/login") &&
    !next.includes("//") &&
    !next.includes("\\")
    ? next
    : "/admin";
}

export async function signIn(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = email
    ? await db.query.adminUsers.findFirst({
        where: eq(adminUsers.email, email),
      })
    : undefined;
  // Always run one hash check so response time doesn't reveal unknown emails.
  const valid = await verifyPassword(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );

  if (!user || !valid || !user.active) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { error: "Email or password is incorrect.", email };
  }

  await db
    .update(adminUsers)
    .set({ lastLoginAt: sql`now()` })
    .where(eq(adminUsers.id, user.id));
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function signOut() {
  await destroySession();
  redirect("/admin/login");
}
