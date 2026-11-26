import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, Check } from "lucide-react";

import { ClearCart } from "@/components/checkout/clear-cart";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { getOrderByReference } from "@/db/orders";
import { formatMeasurements } from "@/lib/measurements";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order status",
  robots: { index: false },
};

export default function CheckoutCompletePage({
  searchParams,
}: PageProps<"/checkout/complete">) {
  // The reference is per-visit URL data, so it's read behind Suspense.
  return (
    <Suspense fallback={<ResultSkeleton />}>
      <Result searchParams={searchParams} />
    </Suspense>
  );
}

async function Result({
  searchParams,
}: Pick<PageProps<"/checkout/complete">, "searchParams">) {
  const { reference } = await searchParams;
  if (typeof reference !== "string") notFound();
  const order = await getOrderByReference(reference);
  if (!order) notFound();

  if (order.status === "paid") {
    return (
      <>
        <ClearCart reference={order.reference} />
        <Banner>
          Order <Accent>confirmed</Accent>
        </Banner>
        <Section>
          <div className="mx-auto flex max-w-2xl flex-col gap-8">
            <div className="flex items-start gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <Check aria-hidden className="size-5" />
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-h5 font-medium">
                  Thank you, {order.customerName.split(" ")[0]}.
                </p>
                <p className="text-foreground/60">
                  Your payment went through. We&rsquo;ll deliver to{" "}
                  {order.addressLine}, {order.city}, {order.state}, and send
                  updates to {order.email}.
                </p>
                <p className="mt-2 text-sm">
                  Order reference:{" "}
                  <span className="font-medium tabular-nums">
                    {order.reference}
                  </span>
                </p>
              </div>
            </div>
            <div className="bg-surface p-6 lg:p-8">
              <ul className="flex flex-col gap-3 border-b pb-5 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4">
                    <span>
                      <span className="font-medium">{item.productName}</span>
                      <span className="block text-foreground/60">
                        Size {item.size} × {item.quantity}
                      </span>
                      {item.measurements ? (
                        <span className="block text-foreground/60">
                          {formatMeasurements(item.measurements)}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatPrice(
                        item.unitPriceCents * item.quantity,
                        order.currency,
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="flex flex-col gap-3 pt-5 text-sm">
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
                <div className="flex justify-between gap-4 border-t pt-3 text-base font-medium">
                  <dt>Total paid</dt>
                  <dd className="tabular-nums">
                    {formatPrice(order.totalCents, order.currency)}
                  </dd>
                </div>
              </dl>
            </div>
            <Link
              href="/products"
              className={buttonVariants({ className: "self-start" })}
            >
              Continue shopping
              <ArrowRight aria-hidden />
            </Link>
          </div>
        </Section>
      </>
    );
  }

  const stillPending = order.status === "pending";
  return (
    <>
      <Banner>
        {stillPending ? (
          <>
            Confirming <Accent>payment</Accent>
          </>
        ) : (
          <>
            Payment <Accent>not completed</Accent>
          </>
        )}
      </Banner>
      <Section>
        <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
          <p className="text-foreground/60">
            {stillPending
              ? "We haven't received confirmation from Paystack yet. This usually takes a few seconds."
              : "Your payment didn't go through, and you haven't been charged. Your cart is still saved."}
          </p>
          <p className="text-sm">
            Reference:{" "}
            <span className="font-medium tabular-nums">{order.reference}</span>
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {stillPending ? (
              <Link
                href={`/checkout/complete?reference=${encodeURIComponent(order.reference)}`}
                className={buttonVariants()}
              >
                Check again
              </Link>
            ) : (
              <Link href="/checkout" className={buttonVariants()}>
                Try again
              </Link>
            )}
            <Link
              href="/cart"
              className={buttonVariants({ variant: "secondary" })}
            >
              Back to cart
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-surface pt-8 pb-8 lg:pt-12 lg:pb-12">
      <Container>
        <Heading as="h1" size="display" className="text-center">
          {children}
        </Heading>
      </Container>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div aria-busy="true" aria-label="Checking your order">
      <div className="h-40 animate-pulse bg-surface lg:h-56" />
      <Section>
        <div className="mx-auto h-48 max-w-2xl animate-pulse bg-surface" />
      </Section>
    </div>
  );
}
