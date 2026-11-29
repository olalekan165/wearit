import { describe, expect, it } from "vitest";

import { getDashboardMetrics, listOrders } from "@/db/admin";

import {
  makeCategory,
  makeProduct,
  placeOrder,
  placePaidOrder,
} from "../setup/fixtures";

const M = { bust: 36, waist: 30, hips: 40, height: 66, length: 45 };

async function catalogue() {
  const dresses = await makeCategory({ slug: "dresses", name: "Dresses" });
  const tops = await makeCategory({ slug: "tops", name: "Tops" });
  await makeProduct({
    categoryId: dresses.id,
    slug: "gown",
    name: "Gown",
    priceCents: 5_000_000,
    stockQuantity: 9,
  });
  await makeProduct({
    categoryId: tops.id,
    slug: "tee",
    name: "Tee",
    priceCents: 1_000_000,
    stockQuantity: 9,
  });
}

describe("listOrders", () => {
  // Regression: these subqueries once compared order_items.id with itself
  // because Drizzle leaves single-table columns unqualified (fixed in 22ab468).
  it("counts each order's own items and finds its first item", async () => {
    await catalogue();
    const big = await placePaidOrder([
      { slug: "gown", size: "Custom", quantity: 1, measurements: M },
      { slug: "tee", size: "S", quantity: 2 },
    ]);
    const small = await placePaidOrder([
      { slug: "tee", size: "L", quantity: 1 },
    ]);

    const { rows, total } = await listOrders({});
    expect(total).toBe(2);
    const byRef = Object.fromEntries(rows.map((r) => [r.reference, r]));
    expect(byRef[big.reference]).toMatchObject({
      itemCount: 3,
      firstItemName: "Gown",
      hasCustom: true,
    });
    expect(byRef[small.reference]).toMatchObject({
      itemCount: 1,
      firstItemName: "Tee",
      hasCustom: false,
    });
    expect(
      (await listOrders({ custom: true })).rows.map((r) => r.reference),
    ).toEqual([big.reference]);
  });

  it("searches by reference, customer, email and product name", async () => {
    await catalogue();
    const order = await placePaidOrder([
      { slug: "gown", size: "M", quantity: 1 },
    ]);
    for (const q of [
      order.reference.slice(4, 10),
      "ada shop",
      "shopper@example",
      "gow",
    ])
      expect((await listOrders({ q })).total, q).toBe(1);
    expect((await listOrders({ q: "100%_" })).total).toBe(0);
  });
});

describe("getDashboardMetrics", () => {
  it("adds up paid, non-cancelled sales and the checkout funnel", async () => {
    await catalogue();
    await placePaidOrder([{ slug: "gown", size: "M", quantity: 1 }]);
    await placePaidOrder([{ slug: "tee", size: "S", quantity: 3 }]);
    await placeOrder([{ slug: "tee", size: "S", quantity: 1 }]); // started, never paid

    const m = await getDashboardMetrics(30);
    // 5,000,000 + 3 × 1,000,000 in items, plus Lagos delivery on each order.
    expect(m.orders.now).toBe(2);
    expect(m.units.now).toBe(4);
    expect(m.revenue.now).toBe(8_000_000 + 2 * 250_000);
    expect(m.checkouts).toMatchObject({ started: 3, paid: 2 });
    expect(m.byCategory).toEqual([
      { name: "Dresses", revenue: 5_000_000, units: 1 },
      { name: "Tops", revenue: 3_000_000, units: 3 },
    ]);
    expect(m.byState).toEqual([
      { state: "Lagos", orders: 2, prevOrders: 0, revenue: 8_500_000 },
    ]);
    expect(m.series).toHaveLength(30);
    expect(m.series.reduce((sum, d) => sum + d.revenue, 0)).toBe(8_500_000);
  });
});
