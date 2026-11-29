/**
 * Admin form rules, shared by the browser (instant feedback) and Server
 * Actions (trusted). Money is typed in naira and stored as kobo integers,
 * converted by string parsing so floats never touch it.
 */

/** "189,000" or "189000.50" → 18900050 kobo; null when not a valid amount. */
export function parseNaira(text: string): number | null {
  const clean = text.replace(/[₦,\s]/g, "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  const kobo = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(kobo) && kobo <= 2_000_000_000 ? kobo : null;
}

/** 18900050 → "189000.50"; whole naira drop the decimals. */
export function koboToNairaText(kobo: number) {
  const naira = Math.floor(kobo / 100);
  const rest = kobo % 100;
  return rest ? `${naira}.${String(rest).padStart(2, "0")}` : String(naira);
}

export function parseStock(text: string): number | null {
  const clean = text.trim();
  if (!/^\d{1,6}$/.test(clean)) return null;
  return Number(clean);
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "Satin Bomber Jacket!" → "satin-bomber-jacket". */
export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export type ProductInput = {
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  imageUrl: string;
  imageAlt: string;
};

export type ProductFieldErrors = Partial<Record<keyof ProductInput, string>>;

export type ProductValues = {
  name: string;
  slug: string;
  description: string;
  categoryId: number;
  priceCents: number;
  compareAtPriceCents: number | null;
  stockQuantity: number;
  imageUrl: string;
  imageAlt: string;
};

/** Shape checks only; the server adds image-host, category and slug-unique checks. */
export function validateProduct(
  input: ProductInput,
):
  | { ok: true; values: ProductValues }
  | { ok: false; errors: ProductFieldErrors } {
  const errors: ProductFieldErrors = {};
  const name = input.name.trim();
  const slug = input.slug.trim();
  const description = input.description.trim();
  const imageAlt = input.imageAlt.trim();
  const imageUrl = input.imageUrl.trim();

  if (name.length < 2 || name.length > 120)
    errors.name = "Enter a name (2–120 characters).";
  if (!SLUG_PATTERN.test(slug) || slug.length > 80)
    errors.slug = "Use lower-case letters, numbers and hyphens.";
  if (description.length < 10 || description.length > 2000)
    errors.description = "Enter a description (10–2,000 characters).";
  const categoryId = Number(input.categoryId);
  if (!Number.isInteger(categoryId) || categoryId < 1)
    errors.categoryId = "Choose a category.";

  const priceCents = parseNaira(input.price);
  if (priceCents === null) errors.price = "Enter a price in naira, e.g. 45000.";
  let compareAtPriceCents: number | null = null;
  if (input.compareAtPrice.trim()) {
    compareAtPriceCents = parseNaira(input.compareAtPrice);
    if (compareAtPriceCents === null)
      errors.compareAtPrice = "Enter an amount in naira, or leave it empty.";
    else if (priceCents !== null && compareAtPriceCents <= priceCents)
      errors.compareAtPrice = "Must be higher than the price.";
  }
  const stockQuantity = parseStock(input.stock);
  if (stockQuantity === null) errors.stock = "Enter a whole number, 0 or more.";

  if (!imageUrl) errors.imageUrl = "Upload a photo.";
  if (imageAlt.length < 3 || imageAlt.length > 200)
    errors.imageAlt =
      "Describe the photo for screen readers (3–200 characters).";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    values: {
      name,
      slug,
      description,
      categoryId,
      priceCents: priceCents!,
      compareAtPriceCents,
      stockQuantity: stockQuantity!,
      imageUrl,
      imageAlt,
    },
  };
}
