"use server";

import { refresh, updateTag } from "next/cache";

import {
  advanceFulfilment,
  clearAttention,
  getOrderWithEvents,
} from "@/db/admin";
import { finalizeOrder } from "@/db/orders";
import { CATALOG_TAG } from "@/db/queries";
import { requireAdmin } from "@/lib/auth/session";
import { isFulfilmentStatus, nextStages } from "@/lib/fulfilment";
import { logError } from "@/lib/log";
import { verifyTransaction } from "@/lib/paystack";

export type OrderActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
};

const MAX_NOTE = 500;

/**
 * Moves an order to its next stage. The allowed-transition check runs here
 * against the stored order, not the browser's idea of it.
 */
export async function moveOrder(
  _previous: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  const admin = await requireAdmin("orders:fulfil");
  const reference = String(formData.get("reference") ?? "");
  const from = formData.get("from");
  const to = formData.get("to");
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, MAX_NOTE);
  if (!reference || !isFulfilmentStatus(from) || !isFulfilmentStatus(to))
    return { error: "Something went wrong. Refresh and try again." };

  const order = await getOrderWithEvents(reference);
  if (!order || order.status !== "paid")
    return { error: "Only paid orders can be moved." };
  const hasCustom = order.items.some((item) => item.measurements);
  if (!nextStages(from, { hasCustom }).includes(to))
    return {
      error:
        hasCustom && from === "new" && to === "ready"
          ? "Custom pieces must go through production first."
          : "That step isn't allowed from this stage.",
    };

  const result = await advanceFulfilment({
    reference,
    from,
    to,
    note: note || null,
    adminUserId: admin.id,
  });
  if (!result.ok) return { error: result.error };
  if (result.restocked) updateTag(CATALOG_TAG);
  refresh();
  return {
    ok: true,
    message:
      to === "cancelled"
        ? `Order cancelled${result.restocked ? " and stock returned" : ""}. Refund the customer in your Paystack dashboard.`
        : "Order updated.",
  };
}

export async function markHandled(formData: FormData) {
  await requireAdmin("orders:fulfil");
  const reference = String(formData.get("reference") ?? "");
  if (reference) await clearAttention(reference);
  refresh();
}

/** For pending orders whose webhook never arrived (e.g. local development). */
export async function checkPayment(
  _previous: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  await requireAdmin("orders:fulfil");
  const reference = String(formData.get("reference") ?? "");
  if (!reference) return { error: "Missing order reference." };
  try {
    const transaction = await verifyTransaction(reference);
    const outcome = await finalizeOrder(transaction);
    if (outcome === "paid") updateTag(CATALOG_TAG);
    refresh();
    switch (outcome) {
      case "paid":
      case "already-paid":
        return { ok: true, message: "Payment confirmed. The order is paid." };
      case "not-paid":
        return {
          ok: true,
          message: `Paystack says this payment is ${transaction.status}.`,
        };
      case "mismatch":
        return {
          error:
            "The amount paid doesn't match the order. Check it in Paystack.",
        };
      default:
        return { error: "Order not found." };
    }
  } catch (error) {
    logError("paystack_verify_failed", error, { reference, source: "admin" });
    return {
      error:
        "Paystack has no completed payment for this order yet, or couldn't be reached.",
    };
  }
}
