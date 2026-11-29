"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { productHasOrders } from "@/db/admin";
import { CATALOG_TAG } from "@/db/queries";
import { categories, products } from "@/db/schema";
import {
  validateProduct,
  type ProductFieldErrors,
  type ProductInput,
  type ProductValues,
} from "@/lib/admin/validation";
import { requireAdmin } from "@/lib/auth/session";
import {
  isAllowedImageUrl,
  signUpload,
  type UploadSignature,
} from "@/lib/cloudinary";

export type ProductFormState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: ProductFieldErrors;
};

const FIELDS: (keyof ProductInput)[] = [
  "name",
  "slug",
  "description",
  "categoryId",
  "price",
  "compareAtPrice",
  "stock",
  "imageUrl",
  "imageAlt",
];

function readInput(formData: FormData): ProductInput {
  return Object.fromEntries(
    FIELDS.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as ProductInput;
}

/** Shared checks plus the ones only the server can make. */
async function check(
  input: ProductInput,
): Promise<
  { ok: true; values: ProductValues } | { ok: false; state: ProductFormState }
> {
  const result = validateProduct(input);
  const fieldErrors: ProductFieldErrors = result.ok ? {} : { ...result.errors };
  if (input.imageUrl.trim() && !isAllowedImageUrl(input.imageUrl.trim()))
    fieldErrors.imageUrl =
      "Upload the photo here; links from other sites aren't allowed.";
  if (result.ok) {
    const category = await db.query.categories.findFirst({
      where: eq(categories.id, result.values.categoryId),
    });
    if (!category) fieldErrors.categoryId = "Choose a category.";
  }
  if (!result.ok || Object.keys(fieldErrors).length > 0)
    return {
      ok: false,
      state: { error: "Check the fields marked below.", fieldErrors },
    };
  return { ok: true, values: result.values };
}

function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function createProduct(
  _previous: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin("catalog:edit");
  const checked = await check(readInput(formData));
  if (!checked.ok) return checked.state;

  let id: number;
  try {
    const [row] = await db
      .insert(products)
      .values(checked.values)
      .returning({ id: products.id });
    id = row.id;
  } catch (error) {
    if (isUniqueViolation(error))
      return {
        error: "Check the fields marked below.",
        fieldErrors: { slug: "Another product already uses this web address." },
      };
    throw error;
  }
  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${id}?created=1`);
}

/** Slugs are fixed after creation (carts and links use them), so it's ignored here. */
export async function updateProduct(
  _previous: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin("catalog:edit");
  const id = Number(formData.get("id"));
  const existing = Number.isInteger(id)
    ? await db.query.products.findFirst({ where: eq(products.id, id) })
    : undefined;
  if (!existing) return { error: "This product no longer exists." };

  const checked = await check({ ...readInput(formData), slug: existing.slug });
  if (!checked.ok) return checked.state;
  const { slug: _slug, ...values } = checked.values;
  void _slug;
  await db.update(products).set(values).where(eq(products.id, id));
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Saved. The store shows the changes now." };
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin("catalog:edit");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  if (await productHasOrders(id))
    redirect(`/admin/products/${id}?delete=blocked`);
  await db.delete(products).where(eq(products.id, id));
  updateTag(CATALOG_TAG);
  redirect("/admin/products?deleted=1");
}

export type SignResult =
  { ok: true; upload: UploadSignature } | { ok: false; error: string };

/** A short-lived signature for one direct upload to Cloudinary. */
export async function signImageUpload(): Promise<SignResult> {
  await requireAdmin("catalog:edit");
  const upload = signUpload();
  return upload
    ? { ok: true, upload }
    : {
        ok: false,
        error:
          "Photo uploads aren't set up yet. Add the Cloudinary keys to the environment.",
      };
}
