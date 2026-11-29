import { revalidateTag } from "next/cache";

import { finalizeOrder } from "@/db/orders";
import { CATALOG_TAG } from "@/db/queries";
import { logError } from "@/lib/log";
import { verifyTransaction } from "@/lib/paystack";

/**
 * Paystack sends the shopper here after payment. We never trust the redirect
 * itself: the transaction is verified with Paystack's API, applied through
 * the idempotent finalizer, then the shopper is sent to the result page.
 * The webhook does the same work if this request never arrives.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference =
    url.searchParams.get("reference") ?? url.searchParams.get("trxref");
  if (!reference) return Response.redirect(new URL("/cart", url), 303);

  try {
    const transaction = await verifyTransaction(reference);
    const outcome = await finalizeOrder(transaction);
    if (outcome === "paid") revalidateTag(CATALOG_TAG, "max");
  } catch (error) {
    // The result page shows "confirming" and the webhook can still settle it.
    logError("paystack_verify_failed", error, { reference });
  }

  return Response.redirect(
    new URL(
      `/checkout/complete?reference=${encodeURIComponent(reference)}`,
      url,
    ),
    303,
  );
}
