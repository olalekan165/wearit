"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { countActiveOwners } from "@/db/admin";
import { adminUsers } from "@/db/schema";
import {
  hashPassword,
  MIN_PASSWORD_LENGTH,
  temporaryPassword,
} from "@/lib/auth/password";
import { ROLES, type Role } from "@/lib/auth/permissions";
import { destroySessionsFor, requireAdmin } from "@/lib/auth/session";

export type StaffState = {
  ok?: boolean;
  message?: string;
  error?: string;
  /** Shown once, so the owner can pass it on. */
  password?: string;
  fieldErrors?: {
    name?: string;
    email?: string;
    role?: string;
    password?: string;
    confirmPassword?: string;
  };
};

const isRole = (value: unknown): value is Role =>
  (ROLES as readonly unknown[]).includes(value);

export async function addStaff(
  _previous: StaffState,
  formData: FormData,
): Promise<StaffState> {
  await requireAdmin("staff:manage");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role = formData.get("role");
  const fieldErrors: StaffState["fieldErrors"] = {};
  if (name.length < 2 || name.length > 80)
    fieldErrors.name = "Enter their name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    fieldErrors.email = "Enter a valid email address.";
  if (!isRole(role)) fieldErrors.role = "Choose a role.";
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH || password.length > 200)
    fieldErrors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  else if (confirmPassword !== password)
    fieldErrors.confirmPassword = "The passwords don't match.";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const existing = await db.query.adminUsers.findFirst({
    where: eq(adminUsers.email, email),
  });
  if (existing)
    return { fieldErrors: { email: "Someone already uses this email." } };

  await db.insert(adminUsers).values({
    name,
    email,
    role: role as Role,
    passwordHash: await hashPassword(password),
  });
  refresh();
  return {
    ok: true,
    message: `${name} can now sign in at /admin/login with ${email} and the password you set.`,
  };
}

/** Owner-only changes to another account. Guards keep one active owner. */
export async function updateStaff(
  _previous: StaffState,
  formData: FormData,
): Promise<StaffState> {
  const admin = await requireAdmin("staff:manage");
  const id = Number(formData.get("id"));
  const intent = formData.get("intent");
  const target = Number.isInteger(id)
    ? await db.query.adminUsers.findFirst({ where: eq(adminUsers.id, id) })
    : undefined;
  if (!target) return { error: "Staff member not found." };

  const losesOwner =
    target.role === "owner" &&
    target.active &&
    (intent === "deactivate" ||
      (intent === "role" && formData.get("role") !== "owner"));
  if (losesOwner && (await countActiveOwners()) <= 1)
    return { error: "The shop needs at least one active owner." };

  switch (intent) {
    case "role": {
      const role = formData.get("role");
      if (!isRole(role)) return { error: "Choose a role." };
      if (target.id === admin.id)
        return { error: "You can't change your own role." };
      await db.update(adminUsers).set({ role }).where(eq(adminUsers.id, id));
      refresh();
      return { ok: true, message: "Role updated." };
    }
    case "deactivate": {
      if (target.id === admin.id)
        return { error: "You can't deactivate yourself." };
      await db
        .update(adminUsers)
        .set({ active: false })
        .where(eq(adminUsers.id, id));
      await destroySessionsFor(id);
      refresh();
      return { ok: true, message: "Deactivated and signed out." };
    }
    case "activate": {
      await db
        .update(adminUsers)
        .set({ active: true })
        .where(eq(adminUsers.id, id));
      refresh();
      return { ok: true, message: "Reactivated." };
    }
    case "reset": {
      const password = temporaryPassword();
      await db
        .update(adminUsers)
        .set({ passwordHash: await hashPassword(password) })
        .where(eq(adminUsers.id, id));
      if (target.id !== admin.id) await destroySessionsFor(id);
      refresh();
      return {
        ok: true,
        message: `New temporary password for ${target.name}:`,
        password,
      };
    }
    default:
      return { error: "Unknown action." };
  }
}

/**
 * Removes an account for good. Its sessions go with it (cascade) and order
 * history keeps its entries as "Former staff". Same guards as deactivating.
 */
export async function deleteStaff(formData: FormData) {
  const admin = await requireAdmin("staff:manage");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id === admin.id) return;
  const target = await db.query.adminUsers.findFirst({
    where: eq(adminUsers.id, id),
  });
  if (!target) return;
  // The UI hides this option; the check stops a stale page doing it anyway.
  if (
    target.role === "owner" &&
    target.active &&
    (await countActiveOwners()) <= 1
  )
    return;
  await db.delete(adminUsers).where(eq(adminUsers.id, id));
  refresh();
}
