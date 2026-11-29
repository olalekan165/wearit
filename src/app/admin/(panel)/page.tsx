import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Ruler } from "lucide-react";

import {
  Card,
  change,
  changeNote,
  Funnel,
  KpiTile,
  Meter,
  RankedBars,
  Trend,
} from "@/components/admin/dashboard/panels";
import { SalesChart } from "@/components/admin/dashboard/sales-chart";
import {
  AdminPageHeader,
  CustomTag,
  DataTable,
  EmptyRow,
  formatDateTime,
  OrderStateBadge,
  StockBadge,
  Td,
  Th,
} from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import { TextLink } from "@/components/ui/text-link";
import {
  getDashboardMetrics,
  getDashboardStats,
  METRIC_RANGES,
  type MetricRange,
} from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";
import { cn, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function DashboardPage({
  searchParams,
}: PageProps<"/admin">) {
  const admin = await requireAdmin("dashboard:view");
  const rangeParam = Number(one((await searchParams).range));
  const days: MetricRange = METRIC_RANGES.includes(rangeParam as MetricRange)
    ? (rangeParam as MetricRange)
    : 30;
  const [stats, m] = await Promise.all([
    getDashboardStats(),
    getDashboardMetrics(days),
  ]);
  const stage = (s: keyof typeof stats.byStage) => stats.byStage[s] ?? 0;

  const aov = m.orders.now ? m.revenue.now / m.orders.now : 0;
  const prevAov = m.orders.prev ? m.revenue.prev / m.orders.prev : 0;
  const abandon = (started: number, paid: number) =>
    started === 0 ? 0 : Math.round(((started - paid) / started) * 100);
  const abandonNow = abandon(m.checkouts.started, m.checkouts.paid);
  const abandonPrev = abandon(m.checkouts.prevStarted, m.checkouts.prevPaid);
  const abandonDelta =
    m.checkouts.prevStarted === 0 ? null : abandonNow - abandonPrev;

  const revenueDelta = change(m.revenue.now, m.revenue.prev);
  const ordersDelta = change(m.orders.now, m.orders.prev);
  const aovDelta = change(aov, prevAov);
  const unitsDelta = change(m.units.now, m.units.prev);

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
        description={`How the shop is doing over the last ${days} days.`}
        actions={
          <nav
            aria-label="Date range"
            className="flex items-center gap-1 rounded-full bg-background p-1"
          >
            <CalendarDays
              aria-hidden
              className="mx-2 size-4 text-foreground/50"
            />
            {METRIC_RANGES.map((d) => (
              <Link
                key={d}
                href={d === 30 ? "/admin" : `/admin?range=${d}`}
                aria-current={d === days ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-full px-3 text-sm whitespace-nowrap transition-colors",
                  d === days
                    ? "bg-foreground font-medium text-background"
                    : "text-foreground/60 hover:text-foreground",
                )}
              >
                {d} days
              </Link>
            ))}
          </nav>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <KpiTile
          label="Revenue"
          value={formatPrice(m.revenue.now)}
          delta={revenueDelta}
          note={changeNote(revenueDelta, days)}
        />
        <KpiTile
          label="Paid orders"
          value={m.orders.now.toLocaleString("en-NG")}
          delta={ordersDelta}
          note={changeNote(ordersDelta, days)}
          href="/admin/orders?payment=paid"
        />
        <KpiTile
          label="Avg. order"
          value={formatPrice(aov)}
          delta={aovDelta}
          note={changeNote(aovDelta, days)}
        />
        <KpiTile
          label="Units sold"
          value={m.units.now.toLocaleString("en-NG")}
          delta={unitsDelta}
          note={changeNote(unitsDelta, days)}
        />
        <KpiTile
          label="Unpaid checkouts"
          value={`${abandonNow}%`}
          delta={abandonDelta}
          goodWhen="down"
          unit=" pts"
          note={
            m.checkouts.started === 0
              ? "No checkouts started"
              : `${m.checkouts.started - m.checkouts.paid} of ${m.checkouts.started} checkouts not paid`
          }
          href="/admin/orders?payment=abandoned"
          className="col-span-2 xl:col-span-1"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Card
          title="Sales"
          subtitle={`Revenue by day, against the ${days} days before`}
          aside={
            <div className="flex items-center gap-4 text-sm">
              <span className="flex items-center gap-2">
                <span aria-hidden className="h-0.5 w-4 rounded bg-primary" />
                This period
              </span>
              <span className="flex items-center gap-2 text-foreground/60">
                <span
                  aria-hidden
                  className="w-4 border-t-2 border-dashed border-foreground/30"
                />
                Previous
              </span>
            </div>
          }
        >
          <SalesChart series={m.series} />
        </Card>

        <Card
          title="Checkout funnel"
          subtitle="From checkout started to delivered"
          aside={
            <span className="flex flex-col items-end">
              <span className="text-sm text-foreground/60">Paid rate</span>
              <span className="text-h4 font-medium tabular-nums">
                {m.checkouts.started === 0
                  ? "—"
                  : `${Math.round((m.checkouts.paid / m.checkouts.started) * 100)}%`}
              </span>
            </span>
          }
        >
          <Funnel
            steps={[
              { label: "Started", count: m.checkouts.started },
              { label: "Paid", count: m.checkouts.paid },
              { label: "Shipped", count: m.checkouts.shipped },
              { label: "Delivered", count: m.checkouts.delivered },
            ]}
          />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card title="Fulfilment" subtitle="Paid orders in this period">
          <Meter
            value={m.fulfilment.delivered}
            total={m.fulfilment.paid}
            label="delivered"
          />
          <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-dashed border-foreground/15 pt-4 text-sm">
            {[
              ["Paid", m.fulfilment.paid],
              ["Shipped", m.fulfilment.shipped],
              ["Delivered", m.fulfilment.delivered],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col">
                <dt className="text-foreground/60">{label}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card
          title="Sales by category"
          subtitle="Item revenue, before delivery"
        >
          {m.byCategory.length === 0 ? (
            <p className="text-sm text-foreground/60">
              No sales in this period yet.
            </p>
          ) : (
            <RankedBars rows={m.byCategory} />
          )}
        </Card>

        <Card title="Sales by state" className="lg:col-span-2 xl:col-span-1">
          {m.byState.length === 0 ? (
            <p className="text-sm text-foreground/60">
              No sales in this period yet.
            </p>
          ) : (
            <table className="w-full text-sm">
              <caption className="sr-only">Sales by delivery state</caption>
              <thead>
                <tr className="text-left text-foreground/60">
                  <th scope="col" className="pb-3 font-normal">
                    State
                  </th>
                  <th scope="col" className="pb-3 font-normal">
                    Orders
                  </th>
                  <th scope="col" className="pb-3 text-right font-normal">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody>
                {m.byState.map((s) => (
                  <tr
                    key={s.state}
                    className="border-t border-dashed border-foreground/15"
                  >
                    <th scope="row" className="py-3 text-left font-medium">
                      {s.state}
                    </th>
                    <td className="py-3">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        {s.orders}
                        <Trend now={s.orders} prev={s.prevOrders} />
                      </span>
                    </td>
                    <td className="py-3 text-right tabular-nums">
                      {formatPrice(s.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-title" className="min-w-0">
          <DataTable
            caption="Recent orders"
            minWidth="min-w-[30rem]"
            title={
              <Heading
                id="recent-title"
                as="h2"
                size="h6"
                className="text-foreground/70"
              >
                Recent orders
              </Heading>
            }
            footer={
              <div className="flex justify-end px-3 py-4">
                <TextLink href="/admin/orders" className="text-sm font-medium">
                  All orders
                </TextLink>
              </div>
            }
          >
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
                        {order.firstItemName ?? order.reference}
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

        <div className="flex flex-col gap-4">
          <Card title="To do">
            <ul className="-my-3">
              {todo.map((item) => (
                <li
                  key={item.label}
                  className="border-b border-dashed border-foreground/15 last:border-b-0"
                >
                  <Link
                    href={item.href}
                    className="flex items-center justify-between gap-4 py-3 text-sm hover:text-foreground/70"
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
          </Card>

          <Card title="Low on stock">
            {stats.lowStock.length === 0 ? (
              <p className="text-sm text-foreground/60">
                Everything is well stocked.
              </p>
            ) : (
              <ul className="-my-3">
                {stats.lowStock.map((p) => (
                  <li
                    key={p.id}
                    className="border-b border-dashed border-foreground/15 last:border-b-0"
                  >
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="flex items-center justify-between gap-4 py-3 text-sm hover:text-foreground/70"
                    >
                      <span className="min-w-0 truncate">{p.name}</span>
                      <StockBadge stock={p.stock} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
