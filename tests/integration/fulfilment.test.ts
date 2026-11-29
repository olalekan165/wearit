import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { db } from "@/db";
import {
  advanceFulfilment,
  clearAttention,
  getOrderWithEvents,
} from "@/db/admin";
import { orders } from "@/db/schema";

import {
  makeAdmin,
  makeCategory,
  makeProduct,
  orderByReference,
  placePaidOrder,
  stockOf,
} from "../setup/fixtures";

async function paidOrder(quantity = 2) {
  const category = await makeCategory({ slug: "tops" });
  const product = await makeProduct({
    categoryId: category.id,
    slug: "tee",
    stockQuantity: 5,
  });
  const admin = await makeAdmin();
  const order = await placePaidOrder([{ slug: "tee", size: "M", quantity }]);
  return { product, admin, order };
}

describe("advanceFulfilment", () => {
  it("moves the stage, saves the note and writes history", async () => {
    const { admin, order } = await paidOrder();
    const result = await advanceFulfilment({
      reference: order.reference,
      from: "new",
      to: "in_production",
      note: "Cutting fabric",
      adminUserId: admin.id,
    });
    expect(result).toEqual({ ok: true, restocked: false });
    const detail = await getOrderWithEvents(order.reference);
    expect(detail).toMatchObject({
      fulfilmentStatus: "in_production",
      fulfilmentNote: "Cutting fabric",
    });
    expect(detail!.events).toEqual([
      expect.objectContaining({
        fromStatus: "new",
        toStatus: "in_production",
        note: "Cutting fabric",
      }),
    ]);
    expect(detail!.events[0].adminUser?.name).toBe("Test Staff");
  });

  it("refuses a stale stage, so two staff can't both move an order", async () => {
    const { admin, order } = await paidOrder();
    const move = () =>
      advanceFulfilment({
        reference: order.reference,
        from: "new",
        to: "ready",
        note: null,
        adminUserId: admin.id,
      });
    const results = await Promise.all([move(), move()]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await getOrderWithEvents(order.reference))!.events).toHaveLength(1);
  });

  it("never moves unpaid orders", async () => {
    const { admin, order } = await paidOrder();
    await db
      .update(orders)
      .set({ status: "pending" })
      .where(eq(orders.reference, order.reference));
    const result = await advanceFulfilment({
      reference: order.reference,
      from: "new",
      to: "in_production",
      note: null,
      adminUserId: admin.id,
    });
    expect(result.ok).toBe(false);
  });

  it("returns stock when an order is cancelled", async () => {
    const { product, admin, order } = await paidOrder(2);
    expect(await stockOf(product.id)).toBe(3);
    const result = await advanceFulfilment({
      reference: order.reference,
      from: "new",
      to: "cancelled",
      note: null,
      adminUserId: admin.id,
    });
    expect(result).toEqual({ ok: true, restocked: true });
    expect(await stockOf(product.id)).toBe(5);
  });

  it("doesn't return stock for a flagged order, whose stock was never taken", async () => {
    const { product, admin, order } = await paidOrder(2);
    await db
      .update(orders)
      .set({ needsAttention: true })
      .where(eq(orders.reference, order.reference));
    const result = await advanceFulfilment({
      reference: order.reference,
      from: "new",
      to: "cancelled",
      note: null,
      adminUserId: admin.id,
    });
    expect(result).toEqual({ ok: true, restocked: false });
    expect(await stockOf(product.id)).toBe(3);
  });

  it("clears the attention flag", async () => {
    const { order } = await paidOrder();
    await db
      .update(orders)
      .set({ needsAttention: true })
      .where(eq(orders.reference, order.reference));
    await clearAttention(order.reference);
    expect((await orderByReference(order.reference)).needsAttention).toBe(
      false,
    );
  });
});
