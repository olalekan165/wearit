import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Minimal Paystack client over fetch. Amounts are kobo, which is what our
 * `_cents` columns already hold. `PAYSTACK_API_BASE` exists only so tests can
 * point at a local mock; production uses the real API.
 */
const API_BASE = process.env.PAYSTACK_API_BASE ?? "https://api.paystack.co";

if (process.env.PAYSTACK_API_BASE) {
  // Easy to leave set by accident after testing; make it obvious in the logs.
  console.warn(
    `[paystack] PAYSTACK_API_BASE is set, so Paystack calls go to ${API_BASE} instead of api.paystack.co. Remove it from your env for real payments.`,
  );
}

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set.");
  return key;
}

export type PaystackTransaction = {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  paid_at: string | null;
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as {
    status?: boolean;
    message?: string;
    data?: T;
  } | null;
  if (!response.ok || !body?.status || !body.data) {
    throw new Error(
      `Paystack ${path} failed (${response.status}): ${body?.message ?? "no message"}`,
    );
  }
  return body.data;
}

export function initializeTransaction(input: {
  email: string;
  amount: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}) {
  return call<{ authorization_url: string; reference: string }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        amount: input.amount,
        currency: "NGN",
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: input.metadata,
      }),
    },
  );
}

export function verifyTransaction(reference: string) {
  return call<PaystackTransaction>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );
}

/** Checks `x-paystack-signature`: HMAC-SHA512 of the raw body with the secret key. */
export function verifySignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac("sha512", secretKey()).update(rawBody).digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
