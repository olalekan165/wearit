"use server";

import { refresh, updateTag } from "next/cache";
import { count, eq } from "drizzle-orm";

import { db } from "@/db";
import { CATALOG_TAG } from "@/db/queries";
import { categories, products } from "@/db/schema";
import { SLUG_PATTERN } from "@/lib/admin/validation";
import { requireAdmin } from "@/lib/auth/session";

export type CategoryState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: { name?: string; slug?: string; position?: string };
};

function readName(formData: FormData) {
  return String(formData.get("name") ?? "").trim();
}

function readPosition(formData: FormData) {
  const text = String(formData.get("position") ?? "").trim();
  return /^\d{1,4}$/.test(text) ? Number(text) : null;
}

function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function createCategory(
  _previous: CategoryState,
  formData: FormData,
): Promise<CategoryState> {
  await requireAdmin("catalog:edit");
  const name = readName(formData);
  const slug = String(formData.get("slug") ?? "").trim();
  const position = readPosition(formData);
  const fieldErrors: CategoryState["fieldErrors"] = {};
  if (name.length < 2 || name.length > 60)
    fieldErrors.name = "Enter a name (2–60 characters).";
  if (!SLUG_PATTERN.test(slug) || slug.length > 60)
    fieldErrors.slug = "Use lower-case letters, numbers and hyphens.";
  if (position === null) fieldErrors.position = "Enter a whole number.";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await db.insert(categories).values({ name, slug, position: position! });
  } catch (error) {
    if (isUniqueViolation(error))
      return { fieldErrors: { slug: "Another category already uses this." } };
    throw error;
  }
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true, message: `“${name}” added.` };
}

/** Name and position only; the slug is fixed because it decides sizes and links. */
export async function updateCategory(
  _previous: CategoryState,
  formData: FormData,
): Promise<CategoryState> {
  await requireAdmin("catalog:edit");
  const id = Number(formData.get("id"));
  const name = readName(formData);
  const position = readPosition(formData);
  if (!Number.isInteger(id)) return { error: "Category not found." };
  const fieldErrors: CategoryState["fieldErrors"] = {};
  if (name.length < 2 || name.length > 60)
    fieldErrors.name = "Enter a name (2–60 characters).";
  if (position === null) fieldErrors.position = "Enter a whole number.";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  await db
    .update(categories)
    .set({ name, position: position! })
    .where(eq(categories.id, id));
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin("catalog:edit");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  const [{ n }] = await db
    .select({ n: count() })
    .from(products)
    .where(eq(products.categoryId, id));
  if (n > 0) return; // The UI disables this; the database would refuse anyway.
  await db.delete(categories).where(eq(categories.id, id));
  updateTag(CATALOG_TAG);
  refresh();
}
