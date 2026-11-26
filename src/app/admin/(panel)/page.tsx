import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Ruler } from "lucide-react";

import {
  AdminPageHeader,
  CustomTag,
  DataTable,
  EmptyRow,
  formatDateTime,
  OrderStateBadge,
  StatTile,
  StockBadge,
  Td,
  Th,
} from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import { TextLink } from "@/components/ui/text-link";
import { getDashboardStats } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

export default async function DashboardPage() {
  const admin = await requireAdmin("dashboard:view");
  const stats = await getDashboardStats();
  const stage = (s: keyof typeof stats.byStage) => stats.byStage[s] ?? 0;

  const todo = [
    {
      label: "New orders to start",
      count: stage("new"),
      href: "/admin/orders?stage=new",
    },
    {
      label: "Custom pieces to make",
      count: stats.customOpen,
      href: "/admin/orders?custom=1",
      icon: true,
    },
    {
      label: "Ready to ship",
      count: stage("ready"),
      href: "/admin/orders?stage=ready",
    },
    {
      label: "Paid but out of stock",
      count: stats.flagged,
      href: "/admin/orders?attention=1",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={`Hello, ${admin.name.split(" ")[0]}`}
        description="What needs doing today, and how the shop is selling."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Revenue, last 30 days"
          value={formatPrice(stats.sales.revenue, "NGN")}
          hint={`${stats.sales.orders} paid ${stats.sales.orders === 1 ? "order" : "orders"}`}
        />
        <StatTile
          label="In production"
          value={stage("in_production")}
          href="/admin/orders?stage=in_production"
        />
        <StatTile
          label="Shipped, on the way"
          value={stage("shipped")}
          href="/admin/orders?stage=shipped"
        />
        <StatTile
          label="Products"
          value={stats.products.total}
          hint={`${stats.products.low} low · ${stats.products.soldOut} sold out`}
          href="/admin/products"
        />
      </div>

      <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="recent-title" className="min-w-0">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <Heading id="recent-title" as="h2" size="h5">
              Recent orders
            </Heading>
            <TextLink href="/admin/orders" className="text-sm font-medium">
              All orders
            </TextLink>
          </div>
          <DataTable caption="Recent orders" minWidth="min-w-[30rem]">
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Status</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.length === 0 ? (
                <EmptyRow colSpan={4}>No orders yet.</EmptyRow>
              ) : (
                stats.recent.map((order) => (
                  <tr key={order.id}>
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
                    <Td>{order.customerName}</Td>
                    <Td>
                      <span className="flex flex-wrap gap-1.5">
                        <OrderStateBadge
                          status={order.status}
                          fulfilmentStatus={order.fulfilmentStatus}
                        />
                        {order.hasCustom ? <CustomTag /> : null}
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
        </section>

        <div className="flex flex-col gap-10">
          <section aria-labelledby="todo-title">
            <Heading id="todo-title" as="h2" size="h5" className="mb-4">
              To do
            </Heading>
            <ul className="border-t border-foreground/10">
              {todo.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-4 border-b border-foreground/10 py-3 text-sm hover:bg-foreground/5"
                  >
                    <span className="flex items-center gap-2">
                      {item.icon ? (
                        <Ruler
                          aria-hidden
                          className="size-4 text-foreground/60"
                        />
                      ) : null}
                      {item.label}
                    </span>
                    <span className="flex items-center gap-2">
                      <span
                        className={
                          item.count > 0
                            ? "font-medium tabular-nums"
                            : "text-foreground/60 tabular-nums"
                        }
                      >
                        {item.count}
                      </span>
                      <ArrowRight
                        aria-hidden
                        className="size-4 text-foreground/40"
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="stock-title">
            <Heading id="stock-title" as="h2" size="h5" className="mb-4">
              Low on stock
            </Heading>
            {stats.lowStock.length === 0 ? (
              <p className="text-sm text-foreground/60">
                Everything is well stocked.
              </p>
            ) : (
              <ul className="border-t border-foreground/10">
                {stats.lowStock.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="flex items-center justify-between gap-4 border-b border-foreground/10 py-3 text-sm hover:bg-foreground/5"
                    >
                      <span className="min-w-0 truncate">{p.name}</span>
                      <StockBadge stock={p.stock} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
