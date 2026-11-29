import "server-only";

import { randomBytes } from "node:crypto";
import { and, eq, gte, inArray, ne, sql } from "drizzle-orm";

import type { CartItem } from "@/lib/cart";
import {
  deliveryFee,
  type CheckoutFields,
  type NigerianState,
} from "@/lib/checkout-shared";
import {
  CUSTOM_SIZE,
  isMeasurements,
  lineKey,
  type Measurements,
} from "@/lib/measurements";
import type { PaystackTransaction } from "@/lib/paystack";
import { logError } from "@/lib/log";
import { offersCustomSize, sizesFor } from "@/lib/products";

import { db } from "./index";
import { orderItems, orders, products } from "./schema";

const MAX_LINES = 50;
const MAX_QUANTITY = 99;

export type PricedLine = {
  productId: number;
  slug: string;
  productName: string;
  size: string;
  measurements: Measurements | null;
  unitPriceCents: number;
  quantity: number;
};

export type PricedCart =
  | { ok: true; lines: PricedLine[]; subtotal: number; currency: string }
  | { ok: false; error: string };

/**
 * Re-prices a browser cart from the database. Deliberately uncached: price
 * and stock must be current when money is about to change hands. Only slug,
 * size, quantity and custom measurements are taken from the browser.
 */
export async function priceCart(input: unknown): Promise<PricedCart> {
  if (!Array.isArray(input) || input.length === 0)
    return { ok: false, error: "Your cart is empty." };
  if (input.length > MAX_LINES)
    return { ok: false, error: "Your cart has too many lines." };

  // Merge duplicates and validate shape.
  const merged = new Map<string, CartItem>();
  for (const raw of input) {
    const item = raw as CartItem;
    if (
      typeof item?.slug !== "string" ||
      typeof item.size !== "string" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_QUANTITY ||
      (item.size === CUSTOM_SIZE
        ? !isMeasurements(item.measurements)
        : item.measurements !== undefined)
    )
      return {
        ok: false,
        error: "Your cart couldn't be read. Please refresh.",
      };
    // Rebuilt field by field so nothing else from the browser gets through.
    const measurements =
      item.size === CUSTOM_SIZE
        ? pickMeasurements(item.measurements!)
        : undefined;
    const key = lineKey({ ...item, measurements });
    const existing = merged.get(key);
    merged.set(key, {
      slug: item.slug,
      size: item.size,
      measurements,
      quantity: (existing?.quantity ?? 0) + item.quantity,
    });
  }

  const slugs = [...new Set([...merged.values()].map((i) => i.slug))];
  const rows = await db.query.products.findMany({
    with: { category: true },
    where: inArray(products.slug, slugs),
  });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));

  const lines: PricedLine[] = [];
  const unitsByProduct = new Map<number, number>();
  for (const item of merged.values()) {
    const product = bySlug.get(item.slug);
    if (!product)
      return {
        ok: false,
        error: "An item in your cart is no longer available.",
      };
    const validSize =
      item.size === CUSTOM_SIZE
        ? offersCustomSize(product.category.slug)
        : sizesFor(product.category.slug).includes(item.size);
    if (!validSize)
      return {
        ok: false,
        error: `Choose a valid size for ${product.name}.`,
      };
    const units = (unitsByProduct.get(product.id) ?? 0) + item.quantity;
    unitsByProduct.set(product.id, units);
    if (units > product.stockQuantity)
      return {
        ok: false,
        error:
          product.stockQuantity === 0
            ? `${product.name} has sold out. Remove it from your cart to continue.`
            : `Only ${product.stockQuantity} of ${product.name} left. Update your cart to continue.`,
      };
    lines.push({
      productId: product.id,
      slug: product.slug,
      productName: product.name,
      size: item.size,
      measurements: item.measurements ?? null,
      unitPriceCents: product.priceCents,
      quantity: item.quantity,
    });
  }

  const currencies = new Set(rows.map((r) => r.currency));
  if (currencies.size !== 1)
    return { ok: false, error: "Your cart mixes currencies." };

  const subtotal = lines.reduce(
    (sum, l) => sum + l.unitPriceCents * l.quantity,
    0,
  );
  return { ok: true, lines, subtotal, currency: rows[0].currency };
}

function pickMeasurements(m: Measurements): Measurements {
  return {
    bust: m.bust,
    waist: m.waist,
    hips: m.hips,
    length: m.length,
    height: m.height,
  };
}

function newReference() {
  const time = Date.now().toString(36).toUpperCase();
  const random = randomBytes(4).toString("hex").toUpperCase();
  return `LTP-${time}-${random}`;
}

export async function createPendingOrder(
  fields: CheckoutFields & { state: NigerianState },
  cart: Extract<PricedCart, { ok: true }>,
) {
  const delivery = deliveryFee(fields.state, cart.subtotal);
  const reference = newReference();

  const order = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(orders)
      .values({
        reference,
        email: fields.email.trim(),
        customerName: fields.customerName.trim(),
        phone: fields.phone.trim(),
        addressLine: fields.addressLine.trim(),
        city: fields.city.trim(),
        state: fields.state,
        subtotalCents: cart.subtotal,
        deliveryCents: delivery,
        totalCents: cart.subtotal + delivery,
        currency: cart.currency,
      })
      .returning();
    await tx.insert(orderItems).values(
      cart.lines.map((line) => ({
        orderId: created.id,
        productId: line.productId,
        productName: line.productName,
        size: line.size,
        measurements: line.measurements,
        unitPriceCents: line.unitPriceCents,
        quantity: line.quantity,
      })),
    );
    return created;
  });

  return order;
}

export type FinalizeOutcome =
  "paid" | "already-paid" | "not-paid" | "mismatch" | "not-found";

/**
 * Applies a verified Paystack transaction to its order. Idempotent: the
 * pending → paid flip is a conditional update, so a second call (callback
 * and webhook both arriving) changes nothing and doesn't decrement stock
 * twice. Stock is decremented only where enough remains; otherwise the order
 * is flagged for attention.
 */
export async function finalizeOrder(
  transaction: PaystackTransaction,
): Promise<FinalizeOutcome> {
  return db.transaction(async (tx) => {
    const order = await tx.query.orders.findFirst({
      where: eq(orders.reference, transaction.reference),
      with: { items: true },
    });
    if (!order) return "not-found";
    if (order.status === "paid") return "already-paid";

    if (transaction.status !== "success") {
      if (transaction.status === "failed" || transaction.status === "abandoned")
        await tx
          .update(orders)
          .set({ status: transaction.status })
          .where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
      return "not-paid";
    }

    if (
      transaction.amount !== order.totalCents ||
      transaction.currency !== order.currency
    ) {
      logError("payment_amount_mismatch", undefined, {
        reference: order.reference,
        paidAmount: transaction.amount,
        paidCurrency: transaction.currency,
        expectedAmount: order.totalCents,
        expectedCurrency: order.currency,
      });
      return "mismatch";
    }

    const flipped = await tx
      .update(orders)
      .set({
        status: "paid",
        paidAt: transaction.paid_at
          ? new Date(transaction.paid_at)
          : new Date(),
        paystackTransactionId: String(transaction.id),
      })
      .where(and(eq(orders.id, order.id), ne(orders.status, "paid")))
      .returning({ id: orders.id });
    if (flipped.length === 0) return "already-paid";

    let short = false;
    for (const item of order.items) {
      const updated = await tx
        .update(products)
        .set({
          stockQuantity: sql`${products.stockQuantity} - ${item.quantity}`,
        })
        .where(
          and(
            eq(products.id, item.productId),
            gte(products.stockQuantity, item.quantity),
          ),
        )
        .returning({ id: products.id });
      if (updated.length === 0) short = true;
    }
    if (short) {
      logError("order_paid_short_stock", undefined, {
        reference: order.reference,
      });
      await tx
        .update(orders)
        .set({ needsAttention: true })
        .where(eq(orders.id, order.id));
    }

    return "paid";
  });
}

/** Order and its lines for the confirmation page. */
export function getOrderByReference(reference: string) {
  return db.query.orders.findFirst({
    where: eq(orders.reference, reference),
    with: { items: true },
  });
}
