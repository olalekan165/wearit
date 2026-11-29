import "server-only";

import { asc, count, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import type { CategoryWithCount, Product } from "@/types/product";

import { db } from "./index";
import { categories, products } from "./schema";

/**
 * The storefront's only way into the catalogue. Every read is cached and
 * tagged "catalog", so pages stay statically prerendered; a future admin
 * action can call `updateTag(CATALOG_TAG)` to refresh them immediately.
 */
export const CATALOG_TAG = "catalog";

type ProductRow = typeof products.$inferSelect & {
  category: typeof categories.$inferSelect;
};

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: { slug: row.category.slug, name: row.category.name },
    price: row.priceCents,
    compareAtPrice: row.compareAtPriceCents ?? undefined,
    currency: row.currency,
    stock: row.stockQuantity,
    addedAt: row.publishedAt.toISOString(),
    image: { src: row.imageUrl, alt: row.imageAlt },
  };
}

/** Categories in display order, with how many products each has. */
export async function getCategories(): Promise<CategoryWithCount[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  return db
    .select({
      slug: categories.slug,
      name: categories.name,
      productCount: count(products.id),
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.position), asc(categories.id));
}

/** Every product with its category, in catalogue ("Featured") order. */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const rows = await db.query.products.findMany({
    with: { category: true },
    orderBy: asc(products.id),
  });
  return rows.map(toProduct);
}

/** How many products the New arrivals page shows: two pages of eight. */
export const NEW_ARRIVALS_LIMIT = 16;

/** The most recently published products, newest first. */
export async function getNewArrivals(
  limit = NEW_ARRIVALS_LIMIT,
): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const rows = await db.query.products.findMany({
    with: { category: true },
    orderBy: [desc(products.publishedAt), desc(products.id)],
    limit,
  });
  return rows.map(toProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const row = await db.query.products.findFirst({
    with: { category: true },
    where: eq(products.slug, slug),
  });
  return row ? toProduct(row) : null;
}

/** Slugs to prerender at build time. */
export async function getProductSlugs(): Promise<string[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const rows = await db.select({ slug: products.slug }).from(products);
  return rows.map((r) => r.slug);
}
