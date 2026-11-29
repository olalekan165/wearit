import { createHmac } from "node:crypto";

import { expect, test } from "@playwright/test";

import { insertOrder, orderFor } from "./db";

const sign = (body: string) =>
  createHmac("sha512", "sk_test_e2e").update(body).digest("hex");

test("a signed charge.success settles a pending order; unsigned events are refused", async ({
  request,
}) => {
  const email = "webhook@e2e.test";
  const { reference, total } = await insertOrder({
    slug: "e2e-marker-tee",
    status: "pending",
    email,
  });
  const body = JSON.stringify({
    event: "charge.success",
    data: {
      id: 77,
      status: "success",
      reference,
      amount: total,
      currency: "NGN",
      paid_at: new Date().toISOString(),
    },
  });

  const unsigned = await request.post("/api/webhooks/paystack", {
    data: body,
    headers: { "content-type": "application/json" },
  });
  expect(unsigned.status()).toBe(401);
  const forged = await request.post("/api/webhooks/paystack", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-paystack-signature": sign(body + " "),
    },
  });
  expect(forged.status()).toBe(401);
  expect((await orderFor(email)).status).toBe("pending");

  const signed = await request.post("/api/webhooks/paystack", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-paystack-signature": sign(body),
    },
  });
  expect(signed.status()).toBe(200);
  expect((await orderFor(email)).status).toBe("paid");

  // Paystack retries: a repeat is acknowledged and changes nothing.
  const again = await request.post("/api/webhooks/paystack", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-paystack-signature": sign(body),
    },
  });
  expect(again.status()).toBe(200);
});
