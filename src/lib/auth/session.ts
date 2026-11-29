import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { and, eq, gt, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { adminSessions, adminUsers } from "@/db/schema";

import { can, type Permission, type Role } from "./permissions";

export const SESSION_COOKIE = "latpachams_admin";
const SESSION_DAYS = 7;

export type Admin = { id: number; email: string; name: string; role: Role };

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** Starts a session: random token in an httpOnly cookie, its hash in the DB. */
export async function createSession(adminUserId: number) {
  const token = randomBytes(32).toString("base64url");
  // Postgres computes expiry, so render code never needs new Date().
  await db.transaction(async (tx) => {
    await tx
      .delete(adminSessions)
      .where(
        and(
          eq(adminSessions.adminUserId, adminUserId),
          lt(adminSessions.expiresAt, sql`now()`),
        ),
      );
    await tx.insert(adminSessions).values({
      tokenHash: hashToken(token),
      adminUserId,
      expiresAt: sql`now() + make_interval(days => ${SESSION_DAYS})`,
    });
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

/** The signed-in, active admin for this request, or null. Runs once per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({
      id: adminUsers.id,
      email: adminUsers.email,
      name: adminUsers.name,
      role: adminUsers.role,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.adminUserId))
    .where(
      and(
        eq(adminSessions.tokenHash, hashToken(token)),
        gt(adminSessions.expiresAt, sql`now()`),
        eq(adminUsers.active, true),
      ),
    )
    .limit(1);
  return row ?? null;
});

/**
 * The security check for every admin page and Server Action. Redirects to
 * sign-in without a session; 403 when the role lacks the permission.
 */
export async function requireAdmin(permission?: Permission): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !can(admin, permission)) forbidden();
  return admin;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token)
    await db
      .delete(adminSessions)
      .where(eq(adminSessions.tokenHash, hashToken(token)));
  store.delete({ name: SESSION_COOKIE, path: "/admin" });
}

/** Ends every session for a staff member, e.g. when deactivated or reset. */
export async function destroySessionsFor(adminUserId: number) {
  await db
    .delete(adminSessions)
    .where(eq(adminSessions.adminUserId, adminUserId));
}
