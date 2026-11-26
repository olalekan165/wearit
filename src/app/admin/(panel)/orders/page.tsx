import type { Metadata } from "next";
import Link from "next/link";

import {
  AdminPageHeader,
  CustomTag,
  DataTable,
  EmptyRow,
  formatDateTime,
  OrderStateBadge,
  Pagination,
  StatusBadge,
  Td,
  Th,
} from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { listOrders, type OrderFilters } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";
import {
  FULFILMENT_LABELS,
  isFulfilmentStatus,
  type FulfilmentStatus,
} from "@/lib/fulfilment";
import { cn, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };
export const instant = false;

const STAGE_TABS: { value: FulfilmentStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "To start" },
  { value: "in_production", label: FULFILMENT_LABELS.in_production },
  { value: "ready", label: FULFILMENT_LABELS.ready },
  { value: "shipped", label: FULFILMENT_LABELS.shipped },
  { value: "delivered", label: FULFILMENT_LABELS.delivered },
  { value: "cancelled", label: FULFILMENT_LABELS.cancelled },
];

const PAYMENTS = ["paid", "pending", "failed", "abandoned"] as const;
type Payment = (typeof PAYMENTS)[number];
const PAYMENT_FILTER_LABELS: Record<Payment, string> = {
  paid: "Paid",
  pending: "Awaiting payment",
  failed: "Failed",
  abandoned: "Abandoned",
};

type Query = {
  stage: FulfilmentStatus | "all";
  payment?: Payment;
  custom: boolean;
  attention: boolean;
  page: number;
};

function toHref(q: Query) {
  const params = new URLSearchParams();
  if (q.stage !== "all") params.set("stage", q.stage);
  if (q.payment) params.set("payment", q.payment);
  if (q.custom) params.set("custom", "1");
  if (q.attention) params.set("attention", "1");
  if (q.page > 1) params.set("page", String(q.page));
  const s = params.toString();
  return s ? `/admin/orders?${s}` : "/admin/orders";
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function OrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  await requireAdmin("orders:view");
  const sp = await searchParams;
  const stageParam = one(sp.stage);
  const paymentParam = one(sp.payment);
  const q: Query = {
    stage: isFulfilmentStatus(stageParam) ? stageParam : "all",
    payment: (PAYMENTS as readonly string[]).includes(paymentParam ?? "")
      ? (paymentParam as Payment)
      : undefined,
    custom: one(sp.custom) === "1",
    attention: one(sp.attention) === "1",
    page: Math.max(1, Math.floor(Number(one(sp.page)) || 1)),
  };
  // A stage implies paid, so the payment filter only applies to "All".
  const filters: OrderFilters = {
    stage: q.stage === "all" ? undefined : q.stage,
    payment: q.stage === "all" ? q.payment : undefined,
    custom: q.custom,
    attention: q.attention,
    page: q.page,
  };
  const { rows, total, page, pageSize } = await listOrders(filters);

  const chip = (active: boolean) =>
    buttonVariants({
      variant: active ? "selected" : "secondary",
      size: "sm",
      className: "shrink-0",
    });

  return (
    <>
      <AdminPageHeader
        title="Orders"
        description="Paid orders move from To start through to Delivered."
      />

      <nav aria-label="Order stage" className="relative mb-4">
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {STAGE_TABS.map((tab) => (
            <li key={tab.value} className="shrink-0">
              <Link
                href={toHref({
                  ...q,
                  stage: tab.value,
                  payment: undefined,
                  page: 1,
                })}
                aria-current={q.stage === tab.value ? "page" : undefined}
                className={chip(q.stage === tab.value)}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-1 text-foreground/60">Show only</span>
        <Link
          href={toHref({ ...q, custom: !q.custom, page: 1 })}
          aria-pressed={q.custom}
          className={chip(q.custom)}
        >
          Custom size
        </Link>
        <Link
          href={toHref({ ...q, attention: !q.attention, page: 1 })}
          aria-pressed={q.attention}
          className={chip(q.attention)}
        >
          Needs attention
        </Link>
        {q.stage === "all"
          ? PAYMENTS.map((p) => (
              <Link
                key={p}
                href={toHref({
                  ...q,
                  payment: q.payment === p ? undefined : p,
                  page: 1,
                })}
                aria-pressed={q.payment === p}
                className={chip(q.payment === p)}
              >
                {PAYMENT_FILTER_LABELS[p]}
              </Link>
            ))
          : null}
      </div>

      <DataTable caption="Orders">
        <thead>
          <tr>
            <Th>Order</Th>
            <Th>Customer</Th>
            <Th>Items</Th>
            <Th>Status</Th>
            <Th className="text-right">Total</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={5}>No orders match these filters.</EmptyRow>
          ) : (
            rows.map((order) => (
              <tr key={order.id} className="hover:bg-foreground/[0.02]">
                <Td>
                  <Link
                    href={`/admin/orders/${order.reference}`}
                    className="font-medium tabular-nums underline-offset-4 hover:underline"
                  >
                    {order.reference}
                  </Link>
                  <span className="block text-foreground/60">
                    {formatDateTime(order.createdAt)}
                  </span>
                </Td>
                <Td>
                  {order.customerName}
                  <span className="block text-foreground/60">
                    {order.state}
                  </span>
                </Td>
                <Td className="tabular-nums">{order.itemCount}</Td>
                <Td>
                  <span className="flex flex-wrap gap-1.5">
                    <OrderStateBadge
                      status={order.status}
                      fulfilmentStatus={order.fulfilmentStatus}
                    />
                    {order.hasCustom ? <CustomTag /> : null}
                    {order.needsAttention ? (
                      <StatusBadge tone="primary">Needs attention</StatusBadge>
                    ) : null}
                  </span>
                </Td>
                <Td className="text-right tabular-nums">
                  {formatPrice(order.totalCents, order.currency)}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </DataTable>
      <p
        className={cn(
          "mt-3 text-sm text-foreground/60",
          total === 0 && "sr-only",
        )}
      >
        {total} {total === 1 ? "order" : "orders"}
      </p>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        href={(p) => toHref({ ...q, page: p })}
      />
    </>
  );
}
