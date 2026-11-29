import { describe, expect, it } from "vitest";

import { finalizeOrder, priceCart } from "@/db/orders";
import { DELIVERY_FEE_LAGOS } from "@/lib/checkout-shared";

import {
  makeCategory,
  makeProduct,
  orderByReference,
  placeOrder,
  stockOf,
  successFor,
} from "../setup/fixtures";

const M = { bust: 36, waist: 30, hips: 40, height: 66, length: 45 };

async function shop() {
  const dresses = await makeCategory({ slug: "dresses" });
  const accessories = await makeCategory({ slug: "accessories" });
  const dress = await makeProduct({
    categoryId: dresses.id,
    slug: "wrap-dress",
    priceCents: 3_000_000,
    stockQuantity: 3,
  });
  const bag = await makeProduct({
    categoryId: accessories.id,
    slug: "tote",
    priceCents: 1_500_000,
    stockQuantity: 5,
  });
  return { dress, bag };
}

describe("priceCart", () => {
  it("prices from the database and ignores anything else the browser sends", async () => {
    const { dress } = await shop();
    const result = await priceCart([
      { slug: "wrap-dress", size: "M", quantity: 2, priceCents: 1, name: "x" },
    ]);
    expect(result).toMatchObject({
      ok: true,
      subtotal: 6_000_000,
      currency: "NGN",
    });
    expect(result.ok && result.lines).toEqual([
      expect.objectContaining({
        productId: dress.id,
        unitPriceCents: 3_000_000,
        quantity: 2,
        measurements: null,
      }),
    ]);
  });

  it("merges duplicate lines before checking stock", async () => {
    await shop();
    const result = await priceCart([
      { slug: "wrap-dress", size: "M", quantity: 2 },
      { slug: "wrap-dress", size: "M", quantity: 2 },
    ]);
    expect(result).toEqual({
      ok: false,
      error: "Only 3 of wrap-dress left. Update your cart to continue.",
    });
  });

  it("counts stock across sizes of the same product", async () => {
    await shop();
    const result = await priceCart([
      { slug: "wrap-dress", size: "S", quantity: 2 },
      { slug: "wrap-dress", size: "L", quantity: 2 },
    ]);
    expect(result.ok).toBe(false);
  });

  it("rejects unknown products, sizes the category doesn't have, and bad quantities", async () => {
    await shop();
    expect(
      await priceCart([{ slug: "gone", size: "M", quantity: 1 }]),
    ).toMatchObject({ ok: false });
    expect(
      await priceCart([{ slug: "wrap-dress", size: "30", quantity: 1 }]),
    ).toMatchObject({ ok: false });
    expect(
      await priceCart([{ slug: "wrap-dress", size: "M", quantity: 0 }]),
    ).toMatchObject({ ok: false });
    expect(
      await priceCart([{ slug: "wrap-dress", size: "M", quantity: 1.5 }]),
    ).toMatchObject({ ok: false });
    expect(await priceCart([])).toMatchObject({ ok: false });
  });

  it("accepts Custom with complete measurements and keeps only known fields", async () => {
    await shop();
    const result = await priceCart([
      {
        slug: "wrap-dress",
        size: "Custom",
        quantity: 1,
        measurements: { ...M, extra: 1 },
      },
    ]);
    expect(result.ok && result.lines[0].measurements).toEqual(M);
  });

  it("refuses Custom without valid measurements or for one-size categories", async () => {
    await shop();
    expect(
      await priceCart([{ slug: "wrap-dress", size: "Custom", quantity: 1 }]),
    ).toMatchObject({ ok: false });
    expect(
      await priceCart([
        {
          slug: "wrap-dress",
          size: "Custom",
          quantity: 1,
          measurements: { ...M, bust: 5 },
        },
      ]),
    ).toMatchObject({ ok: false });
    expect(
      await priceCart([
        { slug: "tote", size: "Custom", quantity: 1, measurements: M },
      ]),
    ).toMatchObject({
      ok: false,
      error: "Choose a valid size for tote.",
    });
    // A ready-made size can't smuggle measurements in.
    expect(
      await priceCart([
        { slug: "wrap-dress", size: "M", quantity: 1, measurements: M },
      ]),
    ).toMatchObject({
      ok: false,
    });
  });
});

describe("createPendingOrder and finalizeOrder", () => {
  it("records totals with delivery, then marks paid and takes stock once", async () => {
    const { dress } = await shop();
    const order = await placeOrder([
      { slug: "wrap-dress", size: "M", quantity: 2 },
    ]);
    expect(order).toMatchObject({
      status: "pending",
      subtotalCents: 6_000_000,
      deliveryCents: DELIVERY_FEE_LAGOS,
      totalCents: 6_000_000 + DELIVERY_FEE_LAGOS,
    });

    expect(await finalizeOrder(successFor(order))).toBe("paid");
    expect(await stockOf(dress.id)).toBe(1);
    const paid = await orderByReference(order.reference);
    expect(paid).toMatchObject({
      status: "paid",
      paystackTransactionId: "1234",
      needsAttention: false,
    });
    expect(paid.paidAt).toBeInstanceOf(Date);
  });

  it("is idempotent: the callback and the webhook can both run", async () => {
    const { dress } = await shop();
    const order = await placeOrder([
      { slug: "wrap-dress", size: "M", quantity: 1 },
    ]);
    const [first, second] = await Promise.all([
      finalizeOrder(successFor(order)),
      finalizeOrder(successFor(order)),
    ]);
    expect([first, second].sort()).toEqual(["already-paid", "paid"]);
    expect(await finalizeOrder(successFor(order))).toBe("already-paid");
    expect(await stockOf(dress.id)).toBe(2);
  });

  it("refuses a wrong amount or currency and leaves the order pending", async () => {
    const { dress } = await shop();
    const order = await placeOrder([
      { slug: "wrap-dress", size: "M", quantity: 1 },
    ]);
    expect(
      await finalizeOrder({
        ...successFor(order),
        amount: order.totalCents - 100,
      }),
    ).toBe("mismatch");
    expect(await finalizeOrder({ ...successFor(order), currency: "USD" })).toBe(
      "mismatch",
    );
    expect((await orderByReference(order.reference)).status).toBe("pending");
    expect(await stockOf(dress.id)).toBe(3);
  });

  it("records failed and abandoned payments", async () => {
    await shop();
    const failed = await placeOrder([
      { slug: "tote", size: "One size", quantity: 1 },
    ]);
    expect(
      await finalizeOrder({ ...successFor(failed), status: "failed" }),
    ).toBe("not-paid");
    expect((await orderByReference(failed.reference)).status).toBe("failed");

    const abandoned = await placeOrder([
      { slug: "tote", size: "One size", quantity: 1 },
    ]);
    expect(
      await finalizeOrder({ ...successFor(abandoned), status: "abandoned" }),
    ).toBe("not-paid");
    expect((await orderByReference(abandoned.reference)).status).toBe(
      "abandoned",
    );
  });

  it("takes the payment but flags the order when stock ran out meanwhile", async () => {
    const { dress } = await shop();
    const first = await placeOrder([
      { slug: "wrap-dress", size: "M", quantity: 3 },
    ]);
    const second = await placeOrder([
      { slug: "wrap-dress", size: "S", quantity: 1 },
    ]);
    expect(await finalizeOrder(successFor(first))).toBe("paid");
    expect(await finalizeOrder(successFor(second))).toBe("paid");
    expect(await stockOf(dress.id)).toBe(0);
    expect(await orderByReference(second.reference)).toMatchObject({
      status: "paid",
      needsAttention: true,
    });
  });

  it("returns not-found for an unknown reference", async () => {
    expect(
      await finalizeOrder({
        id: 1,
        status: "success",
        reference: "LTP-NOPE",
        amount: 1,
        currency: "NGN",
        paid_at: null,
      }),
    ).toBe("not-found");
  });
});
