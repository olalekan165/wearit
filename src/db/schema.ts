import { relations, sql } from "drizzle-orm";
import {
  char,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Catalogue schema, first version: categories, products and stock.
 * Carts, orders, variants, images and warehouses are deliberately absent.
 */

export const categories = pgTable("categories", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  /** URL key, e.g. "outerwear" in /products?category=outerwear. */
  slug: text().notNull().unique(),
  name: text().notNull(),
  /** Display order for tabs and tiles; lower comes first. */
  position: integer().notNull().default(0),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const products = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    /** URL key for /products/[slug]. */
    slug: text().notNull().unique(),
    name: text().notNull(),
    description: text().notNull(),
    categoryId: integer()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    /** Money is stored in minor units (cents), never as a float. */
    priceCents: integer().notNull(),
    /** Original price when discounted; must be above the current price. */
    compareAtPriceCents: integer(),
    /** ISO 4217 code. */
    currency: char({ length: 3 }).notNull().default("USD"),
    /** Units available. Low / sold-out states are derived, not stored. */
    stockQuantity: integer().notNull().default(0),
    imageUrl: text().notNull(),
    imageAlt: text().notNull(),
    /** When the product went on sale; drives "Newest". */
    publishedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("products_category_id_idx").on(t.categoryId),
    index("products_published_at_idx").on(t.publishedAt.desc()),
    check("products_price_non_negative", sql`${t.priceCents} >= 0`),
    check(
      "products_compare_at_above_price",
      sql`${t.compareAtPriceCents} IS NULL OR ${t.compareAtPriceCents} > ${t.priceCents}`,
    ),
    check("products_stock_non_negative", sql`${t.stockQuantity} >= 0`),
  ],
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
}));
