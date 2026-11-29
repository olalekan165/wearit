/**
 * Small factories for integration tests. They write through the real schema
 * and the app's own functions, so tests exercise the same paths as the shop.
 */
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { createPendingOrder, finalizeOrder, priceCart } from "@/db/orders";
import { adminUsers, categories, orders, products } from "@/db/schema";
import type { CartItem } from "@/lib/cart";
import type { NigerianState } from "@/lib/checkout-shared";

let counter = 0;
const unique = (prefix: string) => `${prefix}-${++counter}`;

export async function makeCategory(
  overrides: Partial<typeof categories.$inferInsert> = {},
) {
  const slug = overrides.slug ?? unique("category");
  const [row] = await db
    .insert(categories)
    .values({ slug, name: slug, position: counter, ...overrides })
    .returning();
  return row;
}

export async function makeProduct(
  overrides: Partial<typeof products.$inferInsert> & { categoryId: number },
) {
  const slug = overrides.slug ?? unique("product");
  const [row] = await db
    .insert(products)
    .values({
      slug,
      name: slug,
      description: "A product made for tests.",
      priceCents: 1_000_000,
      stockQuantity: 10,
      imageUrl: "https://images.unsplash.com/photo-test",
      imageAlt: "Test photo",
      ...overrides,
    })
    .returning();
  return row;
}

export async function makeAdmin(role: "owner" | "manager" = "owner") {
  const [row] = await db
    .insert(adminUsers)
    .values({
      email: `${unique("staff")}@example.test`,
      name: "Test Staff",
      role,
      passwordHash: "scrypt$16384$8$1$unused$unused",
    })
    .returning();
  return row;
}

export const CUSTOMER = {
  email: "shopper@example.test",
  customerName: "Ada Shopper",
  phone: "08012345678",
  addressLine: "1 Test Street",
  city: "Ikeja",
  state: "Lagos" as const,
};

/** Prices a cart and records a pending order, as checkout does. */
export async function placeOrder(
  items: CartItem[],
  state: NigerianState = "Lagos",
) {
  const cart = await priceCart(items);
  if (!cart.ok) throw new Error(`priceCart failed: ${cart.error}`);
  return createPendingOrder({ ...CUSTOMER, state }, cart);
}

/** A Paystack transaction that matches the order exactly. */
export function successFor(order: {
  reference: string;
  totalCents: number;
  currency: string;
}) {
  return {
    id: 1234,
    status: "success",
    reference: order.reference,
    amount: order.totalCents,
    currency: order.currency,
    paid_at: new Date().toISOString(),
  };
}

/** Places and pays an order. */
export async function placePaidOrder(items: CartItem[]) {
  const order = await placeOrder(items);
  const outcome = await finalizeOrder(successFor(order));
  if (outcome !== "paid") throw new Error(`finalizeOrder: ${outcome}`);
  return order;
}

export async function stockOf(productId: number) {
  const [row] = await db
    .select({ stock: products.stockQuantity })
    .from(products)
    .where(eq(products.id, productId));
  return row.stock;
}

export async function orderByReference(reference: string) {
  const [row] = await db
    .select()
    .from(orders)
    .where(eq(orders.reference, reference));
  return row;
}
