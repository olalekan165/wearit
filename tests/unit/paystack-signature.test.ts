import { createHmac } from "node:crypto";

import { beforeAll, describe, expect, it } from "vitest";

const SECRET = "sk_test_unit_secret";
const body = JSON.stringify({
  event: "charge.success",
  data: { reference: "LTP-1" },
});
const sign = (raw: string, key = SECRET) =>
  createHmac("sha512", key).update(raw).digest("hex");

let verifySignature: (raw: string, signature: string | null) => boolean;

beforeAll(async () => {
  process.env.PAYSTACK_SECRET_KEY = SECRET;
  ({ verifySignature } = await import("@/lib/paystack"));
});

describe("verifySignature", () => {
  it("accepts Paystack's HMAC of the raw body", () => {
    expect(verifySignature(body, sign(body))).toBe(true);
  });

  it("rejects a tampered body, another key or a missing header", () => {
    expect(verifySignature(body.replace("LTP-1", "LTP-2"), sign(body))).toBe(
      false,
    );
    expect(verifySignature(body, sign(body, "sk_test_other"))).toBe(false);
    expect(verifySignature(body, null)).toBe(false);
    expect(verifySignature(body, "not-hex")).toBe(false);
  });
});
