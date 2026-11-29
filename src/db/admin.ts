import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { LOW_STOCK_THRESHOLD } from "@/lib/products";
import type { FulfilmentStatus } from "@/lib/fulfilment";

import { db } from "./index";
import {
  adminUsers,
  categories,
  orderEvents,
  orderItems,
  orders,
  products,
} from "./schema";

/**
 * Admin reads and writes. Deliberately uncached: staff must always see the
 * current state. The storefront keeps reading only through queries.ts.
 * Callers check permissions (requireAdmin) before calling anything here.
 */

/** An order has a made-to-measure line. */
/**
 * The outer order's id for correlated subqueries. Drizzle leaves columns
 * unqualified in single-table selects, so a bare `${orders.id}` inside a
 * subquery on order_items would resolve to order_items.id.
 */
const outerOrderId = sql`${sql.identifier("orders")}.${sql.identifier("id")}`;

const hasCustomLine = sql<boolean>`exists (select 1 from ${orderItems} where ${orderItems.orderId} = ${outerOrderId} and ${orderItems.measurements} is not null)`;

// ── Dashboard ───────────────────────────────────────────────────────────────

export async function getDashboardStats() {
  const [stock, [sales], stages, [flagged], [customOpen], recent, lowStock] =
    await Promise.all([
      db
        .select({
          total: count(),
          soldOut: sql<number>`count(*) filter (where ${products.stockQuantity} <= 0)::int`,
          low: sql<number>`count(*) filter (where ${products.stockQuantity} > 0 and ${products.stockQuantity} <= ${LOW_STOCK_THRESHOLD})::int`,
        })
        .from(products),
      db
        .select({
          orders: count(),
          revenue: sql<number>`coalesce(sum(${orders.totalCents}), 0)::int`,
        })
        .from(orders)
        .where(
          and(
            eq(orders.status, "paid"),
            ne(orders.fulfilmentStatus, "cancelled"),
            sql`${orders.paidAt} >= now() - interval '30 days'`,
          ),
        ),
      db
        .select({ stage: orders.fulfilmentStatus, count: count() })
        .from(orders)
        .where(eq(orders.status, "paid"))
        .groupBy(orders.fulfilmentStatus),
      db
        .select({ count: count() })
        .from(orders)
        .where(and(eq(orders.status, "paid"), eq(orders.needsAttention, true))),
      db
        .select({ count: count() })
        .from(orders)
        .where(
          and(
            eq(orders.status, "paid"),
            inArray(orders.fulfilmentStatus, ["new", "in_production"]),
            hasCustomLine,
          ),
        ),
      listOrders({ page: 1, pageSize: 6 }),
      db
        .select({
          id: products.id,
          name: products.name,
          stock: products.stockQuantity,
        })
        .from(products)
        .where(sql`${products.stockQuantity} <= ${LOW_STOCK_THRESHOLD}`)
        .orderBy(asc(products.stockQuantity), asc(products.name))
        .limit(8),
    ]);

  const byStage = Object.fromEntries(
    stages.map((s) => [s.stage, s.count]),
  ) as Partial<Record<FulfilmentStatus, number>>;

  return {
    products: stock[0],
    sales,
    byStage,
    flagged: flagged.count,
    customOpen: customOpen.count,
    recent: recent.rows,
    lowStock,
  };
}

// ── Products ────────────────────────────────────────────────────────────────

export async function listProducts({
  q,
  category,
}: {
  q?: string;
  category?: string;
}) {
  const filters: SQL[] = [];
  if (q)
    filters.push(ilike(products.name, `%${q.replace(/[%_\\]/g, "\\$&")}%`));
  if (category) filters.push(eq(categories.slug, category));
  return db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      priceCents: products.priceCents,
      compareAtPriceCents: products.compareAtPriceCents,
      currency: products.currency,
      stock: products.stockQuantity,
      imageUrl: products.imageUrl,
      publishedAt: products.publishedAt,
      categoryName: categories.name,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(...filters))
    .orderBy(desc(products.publishedAt), desc(products.id));
}

export function getProductById(id: number) {
  return db.query.products.findFirst({
    where: eq(products.id, id),
    with: { category: true },
  });
}

/** Whether any order line points at the product (blocks deletion). */
export async function productHasOrders(id: number) {
  const [row] = await db
    .select({ count: count() })
    .from(orderItems)
    .where(eq(orderItems.productId, id));
  return row.count > 0;
}

// ── Categories ──────────────────────────────────────────────────────────────

/**
 * Products that appear in at least one order, by category. They can't be
 * deleted (order lines reference them), so neither can their category.
 */
export function listOrderedProducts(categoryId?: number) {
  return db
    .selectDistinct({
      categoryId: products.categoryId,
      id: products.id,
      name: products.name,
    })
    .from(products)
    .innerJoin(orderItems, eq(orderItems.productId, products.id))
    .where(
      categoryId === undefined
        ? undefined
        : eq(products.categoryId, categoryId),
    )
    .orderBy(asc(products.name));
}

/**
 * Deletes a category together with its products, in one transaction.
 * Refused when any of those products appears in an order: order lines keep
 * a link to the product, and the database would reject the delete anyway.
 */
export async function deleteCategoryCascade(
  id: number,
): Promise<"deleted" | "has-orders" | "not-found"> {
  return db.transaction(async (tx) => {
    const [ordered] = await tx
      .select({ n: count() })
      .from(products)
      .innerJoin(orderItems, eq(orderItems.productId, products.id))
      .where(eq(products.categoryId, id));
    if (ordered.n > 0) return "has-orders";
    await tx.delete(products).where(eq(products.categoryId, id));
    const removed = await tx
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
    return removed.length > 0 ? "deleted" : "not-found";
  });
}

export function listCategoriesWithCounts() {
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      position: categories.position,
      productCount: count(products.id),
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.position), asc(categories.id));
}

// ── Orders ──────────────────────────────────────────────────────────────────

export type OrderFilters = {
  /** Fulfilment stage; implies paid. */
  stage?: FulfilmentStatus;
  payment?: "pending" | "paid" | "failed" | "abandoned";
  custom?: boolean;
  attention?: boolean;
  /** Matches the reference, customer name or email, or a product name. */
  q?: string;
  page?: number;
  pageSize?: number;
};

export async function listOrders({
  stage,
  payment,
  custom,
  attention,
  q,
  page = 1,
  pageSize = 50,
}: OrderFilters) {
  const filters: SQL[] = [];
  if (stage) {
    filters.push(eq(orders.status, "paid"));
    filters.push(eq(orders.fulfilmentStatus, stage));
  }
  if (payment) filters.push(eq(orders.status, payment));
  if (custom) filters.push(hasCustomLine);
  if (attention) filters.push(eq(orders.needsAttention, true));
  if (q) {
    const pattern = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    filters.push(
      or(
        ilike(orders.reference, pattern),
        ilike(orders.customerName, pattern),
        ilike(orders.email, pattern),
        sql`exists (select 1 from ${orderItems} where ${orderItems.orderId} = ${outerOrderId} and ${orderItems.productName} ilike ${pattern})`,
      )!,
    );
  }
  const where = and(...filters);

  const [rows, [total]] = await Promise.all([
    db
      .select({
        id: orders.id,
        reference: orders.reference,
        status: orders.status,
        fulfilmentStatus: orders.fulfilmentStatus,
        needsAttention: orders.needsAttention,
        customerName: orders.customerName,
        state: orders.state,
        totalCents: orders.totalCents,
        currency: orders.currency,
        createdAt: orders.createdAt,
        hasCustom: hasCustomLine,
        itemCount: sql<number>`(select coalesce(sum(${orderItems.quantity}), 0)::int from ${orderItems} where ${orderItems.orderId} = ${outerOrderId})`,
        firstItemName: sql<
          string | null
        >`(select ${orderItems.productName} from ${orderItems} where ${orderItems.orderId} = ${outerOrderId} order by ${orderItems.id} limit 1)`,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(orders).where(where),
  ]);
  return { rows, total: total.count, page, pageSize };
}

export type AdminOrderRow = Awaited<
  ReturnType<typeof listOrders>
>["rows"][number];

export function getOrderWithEvents(reference: string) {
  return db.query.orders.findFirst({
    where: eq(orders.reference, reference),
    with: {
      items: { orderBy: asc(orderItems.id) },
      events: {
        orderBy: desc(orderEvents.createdAt),
        with: { adminUser: { columns: { name: true } } },
      },
    },
  });
}

export type FulfilmentResult =
  { ok: true; restocked: boolean } | { ok: false; error: string };

/**
 * Moves a paid order to the next stage and records who did it. The update is
 * conditional on the stage the caller saw, so two staff acting at once can't
 * both apply. Cancelling puts stock back, except for flagged orders, whose
 * stock was never fully taken.
 */
export async function advanceFulfilment({
  reference,
  from,
  to,
  note,
  adminUserId,
}: {
  reference: string;
  from: FulfilmentStatus;
  to: FulfilmentStatus;
  note: string | null;
  adminUserId: number;
}): Promise<FulfilmentResult> {
  return db.transaction(async (tx) => {
    const updated = await tx
      .update(orders)
      .set({
        fulfilmentStatus: to,
        ...(note ? { fulfilmentNote: note } : {}),
      })
      .where(
        and(
          eq(orders.reference, reference),
          eq(orders.status, "paid"),
          eq(orders.fulfilmentStatus, from),
        ),
      )
      .returning({ id: orders.id, needsAttention: orders.needsAttention });
    if (updated.length === 0)
      return {
        ok: false,
        error:
          "This order changed while you were looking at it. Refresh to see its current stage.",
      };
    const order = updated[0];

    await tx.insert(orderEvents).values({
      orderId: order.id,
      adminUserId,
      fromStatus: from,
      toStatus: to,
      note,
    });

    let restocked = false;
    if (to === "cancelled" && !order.needsAttention) {
      const items = await tx
        .select({
          productId: orderItems.productId,
          quantity: orderItems.quantity,
        })
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));
      for (const item of items)
        await tx
          .update(products)
          .set({
            stockQuantity: sql`${products.stockQuantity} + ${item.quantity}`,
          })
          .where(eq(products.id, item.productId));
      restocked = items.length > 0;
    }
    return { ok: true, restocked };
  });
}

export async function clearAttention(reference: string) {
  await db
    .update(orders)
    .set({ needsAttention: false })
    .where(eq(orders.reference, reference));
}

// ── Staff ───────────────────────────────────────────────────────────────────

export function listStaff() {
  return db
    .select({
      id: adminUsers.id,
      email: adminUsers.email,
      name: adminUsers.name,
      role: adminUsers.role,
      active: adminUsers.active,
      lastLoginAt: adminUsers.lastLoginAt,
      createdAt: adminUsers.createdAt,
    })
    .from(adminUsers)
    .orderBy(desc(adminUsers.active), asc(adminUsers.name));
}

export async function countActiveOwners() {
  const [row] = await db
    .select({ count: count() })
    .from(adminUsers)
    .where(and(eq(adminUsers.role, "owner"), eq(adminUsers.active, true)));
  return row.count;
}

// ── Dashboard metrics (selectable window) ───────────────────────────────────

export const METRIC_RANGES = [7, 30, 90] as const;
export type MetricRange = (typeof METRIC_RANGES)[number];

/** Paid and not cancelled: an order that counts as a sale. */
const SALE = sql.raw(
  `o.status = 'paid' and o.fulfilment_status <> 'cancelled'`,
);

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v ?? 0);

/**
 * Sales figures for the last `days` days and the `days` before that, for
 * the dashboard. Days are calendar days in Lagos; money is kobo.
 */
export async function getDashboardMetrics(days: MetricRange) {
  const span = sql`make_interval(days => ${days})`;
  const span2 = sql`make_interval(days => ${days * 2})`;
  const today = sql.raw(`(now() at time zone 'Africa/Lagos')::date`);

  const [kpi, units, checkout, series, byCategory, byState] = await Promise.all(
    [
      db.execute(sql`
        select
          count(*) filter (where o.paid_at >= now() - ${span})::float8 as orders,
          coalesce(sum(o.total_cents) filter (where o.paid_at >= now() - ${span}), 0)::float8 as revenue,
          count(*) filter (where o.paid_at < now() - ${span})::float8 as prev_orders,
          coalesce(sum(o.total_cents) filter (where o.paid_at < now() - ${span}), 0)::float8 as prev_revenue,
          count(*) filter (where o.paid_at >= now() - ${span} and o.fulfilment_status = 'delivered')::float8 as delivered,
          count(*) filter (where o.paid_at >= now() - ${span} and o.fulfilment_status in ('shipped', 'delivered'))::float8 as shipped
        from orders o
        where ${SALE} and o.paid_at >= now() - ${span2}`),
      db.execute(sql`
        select
          coalesce(sum(i.quantity) filter (where o.paid_at >= now() - ${span}), 0)::float8 as units,
          coalesce(sum(i.quantity) filter (where o.paid_at < now() - ${span}), 0)::float8 as prev_units
        from order_items i join orders o on o.id = i.order_id
        where ${SALE} and o.paid_at >= now() - ${span2}`),
      // Every order row is a checkout someone started and was sent to Paystack.
      db.execute(sql`
        select
          count(*) filter (where o.created_at >= now() - ${span})::float8 as started,
          count(*) filter (where o.created_at >= now() - ${span} and o.status = 'paid')::float8 as paid,
          count(*) filter (where o.created_at >= now() - ${span} and o.status = 'paid' and o.fulfilment_status in ('shipped', 'delivered'))::float8 as shipped,
          count(*) filter (where o.created_at >= now() - ${span} and o.status = 'paid' and o.fulfilment_status = 'delivered')::float8 as delivered,
          count(*) filter (where o.created_at < now() - ${span})::float8 as prev_started,
          count(*) filter (where o.created_at < now() - ${span} and o.status = 'paid')::float8 as prev_paid
        from orders o
        where o.created_at >= now() - ${span2}`),
      db.execute(sql`
        select
          to_char(d.day, 'YYYY-MM-DD') as day,
          coalesce(sum(o.total_cents) filter (where o.paid_day = d.day), 0)::float8 as revenue,
          count(o.id) filter (where o.paid_day = d.day)::float8 as orders,
          coalesce(sum(o.total_cents) filter (where o.paid_day = d.day - ${days}::int), 0)::float8 as prev_revenue,
          count(o.id) filter (where o.paid_day = d.day - ${days}::int)::float8 as prev_orders
        from generate_series(
          (${today} - ${days - 1}::int)::timestamp,
          ${today}::timestamp,
          interval '1 day'
        ) as g(ts)
        cross join lateral (select g.ts::date as day) d
        left join (
          select o.id, o.total_cents, (o.paid_at at time zone 'Africa/Lagos')::date as paid_day
          from orders o
          where ${SALE} and o.paid_at >= now() - ${span2} - interval '1 day'
        ) o on o.paid_day in (d.day, d.day - ${days}::int)
        group by d.day
        order by d.day`),
      db.execute(sql`
        select c.name, sum(i.unit_price_cents * i.quantity)::float8 as revenue,
          sum(i.quantity)::float8 as units
        from order_items i
          join orders o on o.id = i.order_id
          join products p on p.id = i.product_id
          join categories c on c.id = p.category_id
        where ${SALE} and o.paid_at >= now() - ${span}
        group by c.name
        order by revenue desc`),
      db.execute(sql`
        select o.state,
          count(*) filter (where o.paid_at >= now() - ${span})::float8 as orders,
          count(*) filter (where o.paid_at < now() - ${span})::float8 as prev_orders,
          coalesce(sum(o.total_cents) filter (where o.paid_at >= now() - ${span}), 0)::float8 as revenue
        from orders o
        where ${SALE} and o.paid_at >= now() - ${span2}
        group by o.state
        having count(*) filter (where o.paid_at >= now() - ${span}) > 0
        order by revenue desc
        limit 5`),
    ],
  );

  const k = kpi[0] as Row;
  const u = units[0] as Row;
  const c = checkout[0] as Row;
  return {
    days,
    revenue: { now: num(k.revenue), prev: num(k.prev_revenue) },
    orders: { now: num(k.orders), prev: num(k.prev_orders) },
    units: { now: num(u.units), prev: num(u.prev_units) },
    checkouts: {
      started: num(c.started),
      paid: num(c.paid),
      shipped: num(c.shipped),
      delivered: num(c.delivered),
      prevStarted: num(c.prev_started),
      prevPaid: num(c.prev_paid),
    },
    fulfilment: {
      paid: num(k.orders),
      shipped: num(k.shipped),
      delivered: num(k.delivered),
    },
    series: ([...series] as Row[]).map((r) => ({
      day: String(r.day),
      revenue: num(r.revenue),
      orders: num(r.orders),
      prevRevenue: num(r.prev_revenue),
      prevOrders: num(r.prev_orders),
    })),
    byCategory: ([...byCategory] as Row[]).map((r) => ({
      name: String(r.name),
      revenue: num(r.revenue),
      units: num(r.units),
    })),
    byState: ([...byState] as Row[]).map((r) => ({
      state: String(r.state),
      orders: num(r.orders),
      prevOrders: num(r.prev_orders),
      revenue: num(r.revenue),
    })),
  };
}

export type DashboardMetrics = Awaited<ReturnType<typeof getDashboardMetrics>>;
