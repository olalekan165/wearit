/**
 * Loads the sample catalogue. Safe to re-run: rows are upserted by slug.
 * Run with `npm run db:seed` (loads .env.local).
 */
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";
import { categories, products } from "./schema";
import { seedCategories, seedProducts } from "./seed-data";

// Not "./index": that module is server-only and meant for Next.js.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema, casing: "snake_case" });

/**
 * On conflict, take the incoming value for each listed field. Keys are the
 * schema's TypeScript names (Drizzle silently ignores unknown keys, so they're
 * typed); the SQL side uses the snake_case column name.
 */
function excluded<T extends Record<string, unknown>>(
  fields: (keyof T & string)[],
) {
  return Object.fromEntries(
    fields.map((field) => [
      field,
      sql.raw(
        `excluded.${field.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`,
      ),
    ]),
  );
}

type CategoryRow = typeof categories.$inferInsert;
type ProductRow = typeof products.$inferInsert;

async function main() {
  await db.transaction(async (tx) => {
    const insertedCategories = await tx
      .insert(categories)
      .values(seedCategories)
      .onConflictDoUpdate({
        target: categories.slug,
        set: excluded<CategoryRow>(["name", "position"]),
      })
      .returning({ id: categories.id, slug: categories.slug });

    const categoryId = new Map(insertedCategories.map((c) => [c.slug, c.id]));

    const rows = seedProducts.map((p) => {
      const id = categoryId.get(p.category);
      if (!id) throw new Error(`Unknown category "${p.category}" on ${p.slug}`);
      const [image] = p.images;
      return {
        slug: p.slug,
        name: p.name,
        description: p.description,
        categoryId: id,
        priceCents: p.price,
        compareAtPriceCents: p.compareAtPrice ?? null,
        currency: p.currency,
        stockQuantity: p.stock,
        imageUrl: image.src,
        imageAlt: image.alt,
        publishedAt: new Date(`${p.addedAt}T00:00:00Z`),
      };
    });

    // Inserted in array order so ids follow the catalogue ("Featured") order.
    await tx
      .insert(products)
      .values(rows)
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          ...excluded<ProductRow>([
            "name",
            "description",
            "categoryId",
            "priceCents",
            "compareAtPriceCents",
            "currency",
            "stockQuantity",
            "imageUrl",
            "imageAlt",
            "publishedAt",
          ]),
          updatedAt: sql`now()`,
        },
      });
  });

  const [{ categoryCount }] = await db
    .select({ categoryCount: sql<number>`count(*)::int` })
    .from(categories);
  const [{ productCount }] = await db
    .select({ productCount: sql<number>`count(*)::int` })
    .from(products);
  console.log(`Seeded ${categoryCount} categories, ${productCount} products.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.end());
