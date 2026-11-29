import { revalidateTag } from "next/cache";

import { finalizeOrder } from "@/db/orders";
import { CATALOG_TAG } from "@/db/queries";
import { logWarn } from "@/lib/log";
import { verifySignature, type PaystackTransaction } from "@/lib/paystack";

/**
 * Paystack webhook. Verifies the signature against the raw body before
 * parsing, then applies `charge.success` through the same idempotent
 * finalizer as the callback page, so it's safe if both run.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!verifySignature(rawBody, request.headers.get("x-paystack-signature"))) {
    logWarn("webhook_bad_signature");
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: PaystackTransaction };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.reference) {
    const outcome = await finalizeOrder(event.data);
    // Stock changed: refresh catalogue pages in the background.
    if (outcome === "paid") revalidateTag(CATALOG_TAG, "max");
  }

  // Acknowledge every signed event so Paystack doesn't keep retrying.
  return new Response("ok", { status: 200 });
}
