"use client";

import { useActionState, useId, useState } from "react";
import { Printer } from "lucide-react";

import {
  checkPayment,
  moveOrder,
  type OrderActionState,
} from "@/app/admin/(panel)/orders/actions";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { FULFILMENT_ACTIONS, type FulfilmentStatus } from "@/lib/fulfilment";

/**
 * Next-step buttons for a paid order, with an optional note (e.g. courier
 * and tracking number). Cancelling asks for confirmation first.
 */
export function StageControls({
  reference,
  current,
  next,
}: {
  reference: string;
  current: FulfilmentStatus;
  next: FulfilmentStatus[];
}) {
  const [state, action, pending] = useActionState<OrderActionState, FormData>(
    moveOrder,
    {},
  );
  const [confirmCancel, setConfirmCancel] = useState(false);
  const statusId = useId();
  const forward = next.filter((s) => s !== "cancelled");
  const canCancel = next.includes("cancelled");

  return (
    <form
      action={action}
      className="flex flex-col gap-4"
      aria-describedby={statusId}
    >
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="from" value={current} />
      {next.length > 0 ? (
        <TextareaField
          label="Note (optional)"
          hint={
            current === "ready"
              ? "Courier and tracking number help with delivery questions."
              : "Saved in the order history."
          }
          name="note"
          rows={2}
          maxLength={500}
        />
      ) : null}
      {confirmCancel ? (
        <div className="flex flex-col gap-3 border border-primary/30 bg-primary/5 p-4">
          <p className="text-sm">
            Cancel this order? Stock goes back on sale. Refund the customer
            yourself in the Paystack dashboard.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              name="to"
              value="cancelled"
              size="sm"
              disabled={pending}
            >
              Yes, cancel order
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setConfirmCancel(false)}
            >
              Keep order
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {forward.map((to, i) => (
            <Button
              key={to}
              type="submit"
              name="to"
              value={to}
              variant={i === 0 ? "primary" : "secondary"}
              size="sm"
              disabled={pending}
            >
              {FULFILMENT_ACTIONS[to]}
            </Button>
          ))}
          {canCancel ? (
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => setConfirmCancel(true)}
              className="underline underline-offset-4"
            >
              Cancel order…
            </Button>
          ) : null}
        </div>
      )}
      <p
        id={statusId}
        role="status"
        className={
          state.error ? "text-sm font-medium" : "text-sm text-foreground/60"
        }
      >
        {state.error ?? state.message}
      </p>
    </form>
  );
}

export function CheckPaymentButton({ reference }: { reference: string }) {
  const [state, action, pending] = useActionState<OrderActionState, FormData>(
    checkPayment,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="reference" value={reference} />
      <Button type="submit" size="sm" variant="secondary" disabled={pending}>
        {pending ? "Checking…" : "Check payment with Paystack"}
      </Button>
      <p role="status" className="text-sm text-foreground/60">
        {state.error ?? state.message}
      </p>
    </form>
  );
}

export function PrintButton() {
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={() => window.print()}
      className="print:hidden"
    >
      <Printer aria-hidden />
      Print
    </Button>
  );
}
