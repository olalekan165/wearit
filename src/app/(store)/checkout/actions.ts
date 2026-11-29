"use server";

import { headers } from "next/headers";

import { createPendingOrder, priceCart } from "@/db/orders";
import {
  isNigerianState,
  validateFields,
  type CheckoutFields,
  type FieldErrors,
} from "@/lib/checkout-shared";
import { initializeTransaction } from "@/lib/paystack";
import { logError } from "@/lib/log";

export type StartCheckoutResult =
  | { ok: true; url: string }
  | { ok: false; error?: string; fieldErrors?: FieldErrors };

/**
 * Validates the form, re-prices the cart from the database, records a
 * pending order and returns Paystack's hosted payment URL. Only slug, size
 * and quantity are accepted from the browser; amounts are computed here.
 */
export async function startCheckout(
  fields: CheckoutFields,
  items: unknown,
): Promise<StartCheckoutResult> {
  const clean: CheckoutFields = {
    email: String(fields?.email ?? ""),
    customerName: String(fields?.customerName ?? ""),
    phone: String(fields?.phone ?? ""),
    addressLine: String(fields?.addressLine ?? ""),
    city: String(fields?.city ?? ""),
    state: String(fields?.state ?? ""),
  };
  const fieldErrors = validateFields(clean);
  if (Object.keys(fieldErrors).length > 0 || !isNigerianState(clean.state))
    return { ok: false, fieldErrors };

  const cart = await priceCart(items);
  if (!cart.ok) return { ok: false, error: cart.error };

  // Where Paystack returns the shopper. Prefer the configured site URL; fall
  // back to this request's origin so a missing env var doesn't break checkout.
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? (await headers()).get("origin");
  if (!siteUrl) {
    logError("checkout_no_site_url");
    return { ok: false, error: "Checkout isn't configured yet." };
  }

  const order = await createPendingOrder(
    { ...clean, state: clean.state },
    cart,
  );

  try {
    const { authorization_url } = await initializeTransaction({
      email: order.email,
      amount: order.totalCents,
      reference: order.reference,
      callbackUrl: new URL(
        `/checkout/callback?reference=${encodeURIComponent(order.reference)}`,
        siteUrl,
      ).toString(),
      metadata: { order_id: order.id },
    });
    return { ok: true, url: authorization_url };
  } catch (error) {
    logError("paystack_initialize_failed", error, {
      reference: order.reference,
    });
    return {
      ok: false,
      error: "We couldn't reach the payment provider. Please try again.",
    };
  }
}
