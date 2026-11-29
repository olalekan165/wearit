/** Direct reads of the e2e test database, for assertions. */
import postgres from "postgres";

import { testDatabaseUrl } from "../setup/test-db";

export const sql = postgres(testDatabaseUrl(), { max: 2, onnotice: () => {} });

export async function stockOf(slug: string) {
  const [row] = await sql<{ stock: number }[]>`
    select stock_quantity as stock from products where slug = ${slug}`;
  return row?.stock;
}

export async function orderFor(email: string) {
  const [row] = await sql<
    {
      reference: string;
      status: string;
      fulfilment_status: string;
      total_cents: number;
      needs_attention: boolean;
    }[]
  >`select reference, status, fulfilment_status, total_cents, needs_attention
    from orders where email = ${email} order by id desc limit 1`;
  return row;
}

/**
 * Inserts an order directly, for admin tests that need one in a given state.
 * Stock is taken for paid orders, as finalizeOrder would.
 */
export async function insertOrder({
  slug,
  quantity = 1,
  status = "paid",
  email = "fixture@e2e.test",
}: {
  slug: string;
  quantity?: number;
  status?: "paid" | "pending";
  email?: string;
}) {
  const [product] = await sql<{ id: number; name: string; price: number }[]>`
    select id, name, price_cents as price from products where slug = ${slug}`;
  const reference = `LTP-E2E-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const total = product.price * quantity;
  const [order] = await sql<{ id: number }[]>`
    insert into orders (reference, email, customer_name, phone, address_line, city, state,
      subtotal_cents, delivery_cents, total_cents, currency, status, paid_at)
    values (${reference}, ${email}, 'Fixture Customer', '08012345678', '1 Fixture Road', 'Ikeja', 'Lagos',
      ${total}, 0, ${total}, 'NGN', ${status}, ${status === "paid" ? sql`now()` : null})
    returning id`;
  await sql`
    insert into order_items (order_id, product_id, product_name, size, unit_price_cents, quantity)
    values (${order.id}, ${product.id}, ${product.name}, 'M', ${product.price}, ${quantity})`;
  if (status === "paid")
    await sql`update products set stock_quantity = stock_quantity - ${quantity} where id = ${product.id}`;
  return { reference, total };
}
