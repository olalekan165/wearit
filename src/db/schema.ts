import { relations, sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import type { Measurements } from "@/lib/measurements";

/**
 * Catalogue schema, first version: categories, products and stock.
 * Orders record guest checkouts paid through Paystack, then staff move them
 * through fulfilment. Carts (kept in the browser), variants, image tables and
 * warehouses are deliberately absent.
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
    /**
     * Money in minor units (hundredths: kobo for NGN), never as a float.
     * The `_cents` name means hundredths, whatever the currency.
     */
    priceCents: integer().notNull(),
    /** Original price when discounted; must be above the current price. */
    compareAtPriceCents: integer(),
    /** ISO 4217 code. */
    currency: char({ length: 3 }).notNull().default("NGN"),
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

/** Where a paid order is in making and delivery. Only meaningful once paid. */
export const fulfilmentStatus = pgEnum("fulfilment_status", [
  "new",
  "in_production",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
]);

export const orderStatus = pgEnum("order_status", [
  "pending",
  "paid",
  "failed",
  "abandoned",
]);

/** A guest checkout. Amounts are kobo, re-priced on the server at creation. */
export const orders = pgTable(
  "orders",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    /** Our reference, also sent to Paystack and used in the callback URL. */
    reference: text().notNull().unique(),
    status: orderStatus().notNull().default("pending"),
    email: text().notNull(),
    customerName: text().notNull(),
    phone: text().notNull(),
    addressLine: text().notNull(),
    city: text().notNull(),
    state: text().notNull(),
    subtotalCents: integer().notNull(),
    deliveryCents: integer().notNull(),
    totalCents: integer().notNull(),
    currency: char({ length: 3 }).notNull().default("NGN"),
    paystackTransactionId: text(),
    /** Paid, but stock ran out before it could be decremented. */
    needsAttention: boolean().notNull().default(false),
    fulfilmentStatus: fulfilmentStatus().notNull().default("new"),
    /** Latest staff note, e.g. courier and tracking number. */
    fulfilmentNote: text(),
    paidAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("orders_status_created_at_idx").on(t.status, t.createdAt),
    check("orders_subtotal_non_negative", sql`${t.subtotalCents} >= 0`),
    check("orders_delivery_non_negative", sql`${t.deliveryCents} >= 0`),
    check(
      "orders_total_is_sum",
      sql`${t.totalCents} = ${t.subtotalCents} + ${t.deliveryCents}`,
    ),
  ],
);

/** One line of an order. Name and price are snapshots at purchase time. */
export const orderItems = pgTable(
  "order_items",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer()
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    productName: text().notNull(),
    size: text().notNull(),
    /** Inches, only when size is "Custom"; see src/lib/measurements.ts. */
    measurements: jsonb().$type<Measurements>(),
    unitPriceCents: integer().notNull(),
    quantity: integer().notNull(),
  },
  (t) => [
    index("order_items_order_id_idx").on(t.orderId),
    check("order_items_price_non_negative", sql`${t.unitPriceCents} >= 0`),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
  ],
);

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderEvents),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const adminRole = pgEnum("admin_role", ["owner", "manager"]);

/** Staff who can sign in to /admin. Created by `npm run admin:create` or an owner. */
export const adminUsers = pgTable("admin_users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  /** Stored lower-cased. */
  email: text().notNull().unique(),
  name: text().notNull(),
  role: adminRole().notNull(),
  /** "scrypt$N$r$p$salt$hash"; see src/lib/auth/password.ts. */
  passwordHash: text().notNull(),
  /** Deactivated staff can't sign in; their sessions are deleted. */
  active: boolean().notNull().default(true),
  lastLoginAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Signed-in admin sessions. Only a hash of the cookie token is stored. */
export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    tokenHash: text().notNull().unique(),
    adminUserId: integer()
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_sessions_admin_user_id_idx").on(t.adminUserId)],
);

/** History of fulfilment changes: who moved an order, when, and why. */
export const orderEvents = pgTable(
  "order_events",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    orderId: integer()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    adminUserId: integer().references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    fromStatus: fulfilmentStatus().notNull(),
    toStatus: fulfilmentStatus().notNull(),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_id_idx").on(t.orderId)],
);

export const adminSessionsRelations = relations(adminSessions, ({ one }) => ({
  adminUser: one(adminUsers, {
    fields: [adminSessions.adminUserId],
    references: [adminUsers.id],
  }),
}));

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, {
    fields: [orderEvents.orderId],
    references: [orders.id],
  }),
  adminUser: one(adminUsers, {
    fields: [orderEvents.adminUserId],
    references: [adminUsers.id],
  }),
}));
