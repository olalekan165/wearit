import type { Metadata } from "next";
import Link from "next/link";

import {
  AdminPageHeader,
  CustomTag,
  DataTable,
  EmptyRow,
  FilterGroup,
  FilterMenu,
  formatDate,
  OrderStateBadge,
  Pagination,
  PaymentBadge,
  SearchBox,
  SegmentedTabs,
  StatusBadge,
  Td,
  Th,
  Toolbar,
} from "@/components/admin/ui";
import { listOrders, type OrderFilters } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";
import {
  FULFILMENT_LABELS,
  isFulfilmentStatus,
  type FulfilmentStatus,
} from "@/lib/fulfilment";
import { formatPrice } from "@/lib/utils";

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
  q: string;
  stage: FulfilmentStatus | "all";
  payment?: Payment;
  custom: boolean;
  attention: boolean;
  page: number;
};

function toHref(q: Query) {
  const params = new URLSearchParams();
  if (q.q) params.set("q", q.q);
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
    q: (one(sp.q) ?? "").trim().slice(0, 100),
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
    q: q.q || undefined,
    page: q.page,
  };
  const { rows, total, page, pageSize } = await listOrders(filters);

  const activeFilters =
    Number(q.custom) + Number(q.attention) + Number(Boolean(q.payment));

  return (
    <>
      <AdminPageHeader
        title="Orders"
        description={`${total} ${total === 1 ? "order" : "orders"}${q.q || activeFilters ? " match" : ""}. Paid orders move from To start through to Delivered.`}
      />

      <SegmentedTabs
        label="Order stage"
        tabs={STAGE_TABS.map((tab) => ({
          label: tab.label,
          href: toHref({ ...q, stage: tab.value, payment: undefined, page: 1 }),
          active: q.stage === tab.value,
        }))}
      />

      <Toolbar>
        <SearchBox
          label="Search orders"
          placeholder="Reference, customer or product"
          defaultValue={q.q}
          hidden={{
            stage: q.stage === "all" ? undefined : q.stage,
            payment: q.payment,
            custom: q.custom ? "1" : undefined,
            attention: q.attention ? "1" : undefined,
          }}
        />
        <FilterMenu active={activeFilters}>
          <FilterGroup
            label="Show only"
            options={[
              {
                label: "Custom size",
                href: toHref({ ...q, custom: !q.custom, page: 1 }),
                active: q.custom,
              },
              {
                label: "Needs attention",
                href: toHref({ ...q, attention: !q.attention, page: 1 }),
                active: q.attention,
              },
            ]}
          />
          {q.stage === "all" ? (
            <FilterGroup
              label="Payment"
              options={PAYMENTS.map((p) => ({
                label: PAYMENT_FILTER_LABELS[p],
                href: toHref({
                  ...q,
                  payment: q.payment === p ? undefined : p,
                  page: 1,
                }),
                active: q.payment === p,
              }))}
            />
          ) : (
            <p className="text-sm text-foreground/60">
              Stage tabs show paid orders. Choose All to filter by payment.
            </p>
          )}
          {activeFilters > 0 ? (
            <Link
              href={toHref({
                ...q,
                custom: false,
                attention: false,
                payment: undefined,
                page: 1,
              })}
              className="w-fit text-sm font-medium text-primary hover:underline"
            >
              Clear filters
            </Link>
          ) : null}
        </FilterMenu>
        {q.q ? (
          <Link
            href={toHref({ ...q, q: "", page: 1 })}
            className="text-sm font-medium text-primary hover:underline"
          >
            Clear search
          </Link>
        ) : null}
      </Toolbar>

      <DataTable
        caption="Orders"
        footer={
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            href={(p) => toHref({ ...q, page: p })}
          />
        }
      >
        <thead>
          <tr>
            <Th>Order</Th>
            <Th>Date</Th>
            <Th>Customer</Th>
            <Th>Payment</Th>
            <Th>Status</Th>
            <Th className="text-right">Total</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={6}>
              {q.q
                ? `No orders match “${q.q}”.`
                : "No orders match these filters."}
            </EmptyRow>
          ) : (
            rows.map((order) => (
              <tr
                key={order.id}
                className="transition-colors hover:bg-foreground/[0.02]"
              >
                <Td className="max-w-64">
                  <Link
                    href={`/admin/orders/${order.reference}`}
                    className="block truncate font-medium underline-offset-4 hover:underline"
                  >
                    {order.firstItemName ?? "Order"}
                    {order.itemCount > 1 ? (
                      <span className="font-normal text-foreground/60">
                        {" "}
                        + {order.itemCount - 1} more
                      </span>
                    ) : null}
                  </Link>
                  <span className="block text-foreground/60 tabular-nums">
                    #{order.reference}
                  </span>
                </Td>
                <Td className="whitespace-nowrap">
                  {formatDate(order.createdAt)}
                </Td>
                <Td>
                  <span className="font-medium">{order.customerName}</span>
                  <span className="block text-foreground/60">
                    {order.state}
                  </span>
                </Td>
                <Td>
                  <PaymentBadge status={order.status} />
                </Td>
                <Td>
                  <span className="flex flex-wrap gap-1.5">
                    {order.status === "paid" ? (
                      <OrderStateBadge
                        status={order.status}
                        fulfilmentStatus={order.fulfilmentStatus}
                      />
                    ) : (
                      <span className="text-foreground/40">—</span>
                    )}
                    {order.hasCustom ? <CustomTag /> : null}
                    {order.needsAttention ? (
                      <StatusBadge tone="primary">Needs attention</StatusBadge>
                    ) : null}
                  </span>
                </Td>
                <Td className="text-right font-medium whitespace-nowrap tabular-nums">
                  {formatPrice(order.totalCents, order.currency)}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </DataTable>
    </>
  );
}
