"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus } from "lucide-react";

import { ProductCard } from "@/components/product/product-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { useCart, useHydrated } from "@/lib/cart";
import {
  formatMeasurements,
  lineKey,
  type Measurements,
} from "@/lib/measurements";
import { stockStatus } from "@/lib/products";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types/product";

type Line = {
  product: Product;
  size: string;
  measurements?: Measurements;
  quantity: number;
  /** Units that can actually be bought now (capped by stock). */
  available: number;
};

/**
 * The cart: line items joined to live catalogue data, plus an order summary.
 * Checkout is blocked while any line is sold out or above available stock,
 * since the server would refuse it.
 */
export function CartView({
  products,
  freeDeliveryThreshold,
  suggestions,
}: {
  products: Product[];
  /** Minor units. */
  freeDeliveryThreshold: number;
  /** Shown when the cart is empty. */
  suggestions: Product[];
}) {
  const hydrated = useHydrated();
  const cart = useCart();
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  // Items whose product no longer exists are skipped.
  const lines: Line[] = cart.items.flatMap((item) => {
    const product = bySlug.get(item.slug);
    if (!product) return [];
    // Stock is per product, so earlier lines of the same product use it up.
    return [
      {
        product,
        size: item.size,
        measurements: item.measurements,
        quantity: item.quantity,
        available: 0,
      },
    ];
  });
  const remaining = new Map(products.map((p) => [p.slug, p.stock]));
  for (const line of lines) {
    const left = remaining.get(line.product.slug) ?? 0;
    line.available = Math.min(line.quantity, left);
    remaining.set(line.product.slug, left - line.available);
  }

  const currency = lines[0]?.product.currency;
  const subtotal = lines.reduce(
    (sum, line) => sum + line.product.price * line.available,
    0,
  );
  // Same count as the header badge: everything in the cart, sold out or not.
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  const freeDelivery = subtotal >= freeDeliveryThreshold;
  const blocked = lines.some((line) => line.available < line.quantity);
  const toFreeDelivery = freeDeliveryThreshold - subtotal;

  if (!hydrated) {
    // The cart lives in this browser; avoid flashing "empty" before reading it.
    return (
      <Section aria-busy="true" aria-label="Loading your cart">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
          <div className="flex flex-col gap-6 border-t pt-6">
            {[0, 1].map((i) => (
              <div key={i} className="flex gap-4">
                <div className="aspect-[4/5] w-24 animate-pulse bg-surface md:w-28" />
                <div className="flex flex-1 flex-col gap-3 pt-1">
                  <div className="h-4 w-1/2 animate-pulse rounded-full bg-surface" />
                  <div className="h-4 w-1/4 animate-pulse rounded-full bg-surface" />
                </div>
              </div>
            ))}
          </div>
          <div className="h-64 animate-pulse bg-surface" />
        </div>
      </Section>
    );
  }

  if (lines.length === 0) {
    return (
      <>
        <Section>
          <div className="flex flex-col items-center gap-4 border-y py-16 text-center">
            <Heading as="h2" size="h3">
              Your cart is <Accent>empty</Accent>
            </Heading>
            <p className="max-w-sm text-foreground/60">
              Pieces you add will wait here until you&rsquo;re ready.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link href="/new-arrivals" className={buttonVariants()}>
                Shop new arrivals
                <ArrowRight aria-hidden />
              </Link>
              <Link
                href="/products"
                className={buttonVariants({ variant: "secondary" })}
              >
                Browse all products
              </Link>
            </div>
          </div>
        </Section>
        {suggestions.length > 0 ? (
          <Section tone="muted" aria-labelledby="cart-suggestions-title">
            <SectionHeader
              title={
                <Heading id="cart-suggestions-title">
                  Just <Accent>in</Accent>
                </Heading>
              }
            />
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
              {suggestions.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
      </>
    );
  }

  return (
    <Section aria-label="Your cart">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-16">
        <div>
          <p className="mb-4 text-sm text-foreground/60">
            {units} {units === 1 ? "item" : "items"}
          </p>
          <ul className="border-t">
            {lines.map((line) => {
              const key = lineKey({ ...line, slug: line.product.slug });
              return (
                <CartLine
                  key={key}
                  line={line}
                  onQuantity={(q) => cart.setQuantity(key, q)}
                  onRemove={() => cart.remove(key)}
                  canIncrease={
                    (remaining.get(line.product.slug) ?? 0) > 0 &&
                    line.available === line.quantity
                  }
                />
              );
            })}
          </ul>
          <TextLink
            href="/products"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium"
          >
            Continue shopping
            <ArrowRight aria-hidden className="size-4" />
          </TextLink>
        </div>

        {/* Order summary; stays in view beside a long list on desktop. */}
        <aside
          aria-labelledby="cart-summary-title"
          className="flex flex-col gap-5 bg-surface p-6 lg:sticky lg:top-32 lg:p-8"
        >
          <Heading id="cart-summary-title" as="h2" size="h5">
            Order summary
          </Heading>
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-foreground/60">Subtotal</dt>
              <dd className="font-medium tabular-nums">
                {formatPrice(subtotal, currency)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-foreground/60">Delivery</dt>
              <dd className="font-medium">
                {freeDelivery ? "Free" : "Calculated at checkout"}
              </dd>
            </div>
          </dl>
          {!freeDelivery ? (
            <p className="text-sm text-foreground/60">
              Add {formatPrice(toFreeDelivery, currency)} more for free
              delivery.
            </p>
          ) : null}
          <div className="flex items-baseline justify-between gap-4 border-t pt-5">
            <span className="font-medium">
              {freeDelivery ? "Total" : "Total before delivery"}
            </span>
            <span className="text-h4 font-medium tabular-nums">
              {formatPrice(subtotal, currency)}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {blocked ? (
              <>
                <Button disabled className="w-full disabled:opacity-60">
                  Checkout
                </Button>
                <p className="text-center text-sm font-medium">
                  Update the items marked above to continue.
                </p>
              </>
            ) : (
              <Link
                href="/checkout"
                className={buttonVariants({ className: "w-full" })}
              >
                Checkout
                <ArrowRight aria-hidden />
              </Link>
            )}
          </div>
        </aside>
      </div>
    </Section>
  );
}

function CartLine({
  line,
  onQuantity,
  onRemove,
  canIncrease,
}: {
  line: Line;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  canIncrease: boolean;
}) {
  const { product, size, measurements, quantity, available } = line;
  const href = `/products/${product.slug}`;
  const soldOut = stockStatus(product) === "sold-out" || available === 0;
  const short = !soldOut && available < quantity;

  return (
    <li className="flex gap-4 border-b py-6 md:gap-6">
      <Link
        href={href}
        className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden bg-surface md:w-28"
        tabIndex={-1}
        aria-hidden
      >
        <Image
          src={product.image.src}
          alt=""
          fill
          sizes="112px"
          className="object-cover"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs text-foreground/60">{product.category.name}</p>
          <Link
            href={href}
            className="font-medium decoration-foreground/30 underline-offset-4 hover:underline"
          >
            {product.name}
          </Link>
          <p className="text-sm text-foreground/60">
            Size: {size} · {formatPrice(product.price, product.currency)}
          </p>
          {measurements ? (
            <p className="text-sm text-foreground/60">
              {formatMeasurements(measurements)}
            </p>
          ) : null}
          {soldOut ? (
            <p className="text-sm font-medium">
              Sold out. Remove it to continue.
            </p>
          ) : short ? (
            <p className="text-sm font-medium">
              Only {available} available, so we&rsquo;ve counted {available}.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:flex-col sm:flex-nowrap sm:items-end sm:justify-between">
          <p className="w-full font-medium tabular-nums sm:order-first sm:w-auto">
            {formatPrice(product.price * available, product.currency)}
          </p>
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label={`Quantity of ${product.name}, size ${size}`}
              className="flex items-center rounded-full border border-foreground/10"
            >
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Decrease quantity"
                onClick={() => onQuantity(quantity - 1)}
              >
                <Minus aria-hidden />
              </Button>
              <span className="min-w-8 text-center text-sm font-medium tabular-nums">
                {quantity}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Increase quantity"
                disabled={!canIncrease}
                onClick={() => onQuantity(quantity + 1)}
              >
                <Plus aria-hidden />
              </Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRemove}
              className="px-2 underline underline-offset-4"
            >
              Remove
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}
