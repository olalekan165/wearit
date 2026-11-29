import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle, Ruler } from "lucide-react";

import {
  CheckPaymentButton,
  PrintButton,
  StageControls,
} from "@/components/admin/order-controls";
import {
  AdminPageHeader,
  CustomTag,
  formatDateTime,
  FulfilmentBadge,
  PaymentBadge,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { getOrderWithEvents } from "@/db/admin";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";
import { FULFILMENT_LABELS, nextStages } from "@/lib/fulfilment";
import { MEASUREMENT_FIELDS } from "@/lib/measurements";
import { formatPrice } from "@/lib/utils";

import { markHandled } from "../actions";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/admin/orders/[reference]">): Promise<Metadata> {
  const { reference } = await params;
  return { title: `Order ${reference}` };
}

export default async function OrderPage({
  params,
}: PageProps<"/admin/orders/[reference]">) {
  const admin = await requireAdmin("orders:view");
  const { reference } = await params;
  const order = await getOrderWithEvents(reference);
  if (!order) notFound();

  const paid = order.status === "paid";
  const hasCustom = order.items.some((item) => item.measurements);
  const next = paid ? nextStages(order.fulfilmentStatus, { hasCustom }) : [];
  const canFulfil = can(admin, "orders:fulfil");

  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title={<span className="tabular-nums">{order.reference}</span>}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        actions={<PrintButton />}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem] print:block">
        <div className="flex min-w-0 flex-col gap-4 print:gap-8">
          {order.needsAttention ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-background p-5 sm:flex-row sm:items-center sm:justify-between print:hidden">
              <p className="flex gap-3 text-sm">
                <AlertTriangle
                  aria-hidden
                  className="size-5 shrink-0 text-primary"
                />
                Paid, but stock ran out before it could be reserved. Restock or
                contact the customer, then mark it handled.
              </p>
              {canFulfil ? (
                <form action={markHandled}>
                  <input
                    type="hidden"
                    name="reference"
                    value={order.reference}
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    Mark handled
                  </Button>
                </form>
              ) : null}
            </div>
          ) : null}

          <section
            aria-labelledby="items-title"
            className="rounded-2xl bg-background p-5 sm:p-6 print:rounded-none print:p-0"
          >
            <Heading id="items-title" as="h2" size="h6" className="mb-4">
              Items
            </Heading>
            <ul className="border-t border-foreground/10">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex break-inside-avoid flex-col gap-4 border-b border-foreground/10 py-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        {item.productName}
                        {item.measurements ? <CustomTag /> : null}
                      </p>
                      <p className="text-sm text-foreground/60">
                        Size {item.size} × {item.quantity} ·{" "}
                        {formatPrice(item.unitPriceCents, order.currency)} each
                      </p>
                    </div>
                    <p className="font-medium tabular-nums">
                      {formatPrice(
                        item.unitPriceCents * item.quantity,
                        order.currency,
                      )}
                    </p>
                  </div>
                  {item.measurements ? (
                    <div className="rounded-2xl bg-surface p-4 print:rounded-none print:border print:border-foreground/20 print:bg-transparent">
                      <p className="mb-3 flex items-center gap-2 text-sm font-medium">
                        <Ruler aria-hidden className="size-4" />
                        Measurements (inches)
                      </p>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-5">
                        {MEASUREMENT_FIELDS.map((field) => (
                          <div key={field.key} className="flex flex-col">
                            <dt className="text-xs text-foreground/60">
                              {field.label}
                            </dt>
                            <dd className="text-h5 font-medium tabular-nums">
                              {item.measurements![field.key]}″
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
            <dl className="ml-auto flex max-w-xs flex-col gap-2 pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-foreground/60">Subtotal</dt>
                <dd className="tabular-nums">
                  {formatPrice(order.subtotalCents, order.currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-foreground/60">Delivery</dt>
                <dd className="tabular-nums">
                  {order.deliveryCents === 0
                    ? "Free"
                    : formatPrice(order.deliveryCents, order.currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-foreground/10 pt-2 font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">
                  {formatPrice(order.totalCents, order.currency)}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="customer-title"
            className="break-inside-avoid rounded-2xl bg-background p-5 sm:p-6 print:rounded-none print:p-0"
          >
            <Heading id="customer-title" as="h2" size="h6" className="mb-4">
              Customer and delivery
            </Heading>
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <Detail label="Name">{order.customerName}</Detail>
              <Detail label="Phone">
                <a
                  href={`tel:${order.phone}`}
                  className="underline-offset-4 hover:underline"
                >
                  {order.phone}
                </a>
              </Detail>
              <Detail label="Email">
                <a
                  href={`mailto:${order.email}`}
                  className="break-all underline-offset-4 hover:underline"
                >
                  {order.email}
                </a>
              </Detail>
              <Detail label="Deliver to">
                {order.addressLine}
                <br />
                {order.city}, {order.state}
              </Detail>
            </dl>
          </section>
        </div>

        <div className="flex flex-col gap-4 self-start xl:sticky xl:top-10 print:hidden">
          <section
            aria-labelledby="status-title"
            className="flex flex-col gap-4 rounded-2xl bg-background p-5 sm:p-6"
          >
            <Heading id="status-title" as="h2" size="h6">
              Status
            </Heading>
            <div className="flex flex-wrap gap-1.5">
              <PaymentBadge status={order.status} />
              {paid ? (
                <FulfilmentBadge status={order.fulfilmentStatus} />
              ) : null}
            </div>
            {order.fulfilmentNote ? (
              <p className="text-sm">
                <span className="text-foreground/60">Latest note: </span>
                {order.fulfilmentNote}
              </p>
            ) : null}
            {order.paystackTransactionId ? (
              <p className="text-sm text-foreground/60">
                Paystack transaction{" "}
                <span className="text-foreground tabular-nums">
                  {order.paystackTransactionId}
                </span>
              </p>
            ) : null}
            {paid && canFulfil && next.length > 0 ? (
              <StageControls
                reference={order.reference}
                current={order.fulfilmentStatus}
                next={next}
              />
            ) : null}
            {paid && order.fulfilmentStatus === "cancelled" ? (
              <p className="text-sm">
                Cancelled.{" "}
                {order.needsAttention
                  ? "Stock wasn’t returned automatically because this order was flagged; check stock levels."
                  : "Stock was returned to the shop."}{" "}
                Refund the customer in your Paystack dashboard if you
                haven&rsquo;t already.
              </p>
            ) : paid && next.length === 0 ? (
              <p className="text-sm text-foreground/60">
                Delivered. Nothing more to do.
              </p>
            ) : null}
            {order.status === "pending" && canFulfil ? (
              <CheckPaymentButton reference={order.reference} />
            ) : null}
          </section>

          <section
            aria-labelledby="history-title"
            className="rounded-2xl bg-background p-5 sm:p-6"
          >
            <Heading id="history-title" as="h2" size="h6" className="mb-4">
              History
            </Heading>
            <ol className="flex flex-col gap-4 border-l border-foreground/10 pl-5 text-sm">
              {order.events.map((event) => (
                <li key={event.id} className="relative">
                  <span
                    aria-hidden
                    className="absolute top-1.5 -left-[1.4rem] size-2 rounded-full bg-foreground"
                  />
                  <p className="font-medium">
                    {FULFILMENT_LABELS[event.fromStatus]} →{" "}
                    {FULFILMENT_LABELS[event.toStatus]}
                  </p>
                  <p className="text-foreground/60">
                    {formatDateTime(event.createdAt)} ·{" "}
                    {event.adminUser?.name ?? "Former staff"}
                  </p>
                  {event.note ? <p className="mt-1">{event.note}</p> : null}
                </li>
              ))}
              {order.paidAt ? (
                <li className="relative">
                  <span
                    aria-hidden
                    className="absolute top-1.5 -left-[1.4rem] size-2 rounded-full bg-primary"
                  />
                  <p className="font-medium">Paid</p>
                  <p className="text-foreground/60">
                    {formatDateTime(order.paidAt)}
                  </p>
                </li>
              ) : null}
              <li className="relative">
                <span
                  aria-hidden
                  className="absolute top-1.5 -left-[1.4rem] size-2 rounded-full bg-foreground/30"
                />
                <p className="font-medium">Order placed</p>
                <p className="text-foreground/60">
                  {formatDateTime(order.createdAt)}
                </p>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-foreground/60">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
