"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";

import { startCheckout } from "@/app/(store)/checkout/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { Accent, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { useCart, useHydrated } from "@/lib/cart";
import { formatMeasurements, lineKey } from "@/lib/measurements";
import {
  deliveryFee,
  isNigerianState,
  NIGERIAN_STATES,
  validateFields,
  type CheckoutFields,
  type FieldErrors,
} from "@/lib/checkout-shared";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types/product";

const EMPTY_FIELDS: CheckoutFields = {
  email: "",
  customerName: "",
  phone: "",
  addressLine: "",
  city: "",
  state: "",
};

/**
 * Guest checkout: contact and delivery details plus a live summary. The
 * summary here is a preview; the server re-prices everything before payment.
 */
export function CheckoutForm({ products }: { products: Product[] }) {
  const hydrated = useHydrated();
  const cart = useCart();
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const lines = cart.items.flatMap((item) => {
    const product = bySlug.get(item.slug);
    return product ? [{ ...item, product }] : [];
  });
  const currency = lines[0]?.product.currency;
  const subtotal = lines.reduce(
    (sum, l) => sum + l.product.price * l.quantity,
    0,
  );
  const delivery = isNigerianState(fields.state)
    ? deliveryFee(fields.state, subtotal)
    : null;
  const total = subtotal + (delivery ?? 0);

  function update(name: keyof CheckoutFields, value: string) {
    setFields((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = validateFields(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementsByName(first)[0]?.focus();
      return;
    }
    startTransition(async () => {
      const result = await startCheckout(fields, cart.items);
      if (result.ok) {
        // Hand over to Paystack's hosted page; keep the button busy meanwhile.
        window.location.assign(result.url);
        await new Promise(() => {});
      } else {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setFormError(
          result.error ?? "Please check the details highlighted above.",
        );
      }
    });
  }

  if (!hydrated) {
    return (
      <Section aria-busy="true" aria-label="Loading checkout">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
          <div className="flex flex-col gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-full bg-surface"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse bg-surface" />
        </div>
      </Section>
    );
  }

  if (lines.length === 0) {
    return (
      <Section>
        <div className="flex flex-col items-center gap-4 border-y py-16 text-center">
          <Heading as="h2" size="h3">
            Nothing to <Accent>check out</Accent>
          </Heading>
          <p className="max-w-sm text-foreground/60">
            Your cart is empty. Add something you love first.
          </p>
          <Link href="/products" className={buttonVariants()}>
            Browse products
          </Link>
        </div>
      </Section>
    );
  }

  return (
    <Section>
      <form
        noValidate
        onSubmit={submit}
        className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-16"
      >
        <div className="flex flex-col gap-10">
          <fieldset className="flex flex-col gap-5">
            <legend className="mb-5 text-h5 font-medium">Contact</legend>
            <Field
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={fields.email}
              error={errors.email}
              onChange={(e) => update("email", e.target.value)}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Full name"
                name="customerName"
                autoComplete="name"
                value={fields.customerName}
                error={errors.customerName}
                onChange={(e) => update("customerName", e.target.value)}
              />
              <Field
                label="Phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="0801 234 5678"
                value={fields.phone}
                error={errors.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-5">
            <legend className="mb-5 text-h5 font-medium">Delivery</legend>
            <Field
              label="Street address"
              name="addressLine"
              autoComplete="street-address"
              value={fields.addressLine}
              error={errors.addressLine}
              onChange={(e) => update("addressLine", e.target.value)}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="City or town"
                name="city"
                autoComplete="address-level2"
                value={fields.city}
                error={errors.city}
                onChange={(e) => update("city", e.target.value)}
              />
              <SelectField
                label="State"
                name="state"
                autoComplete="address-level1"
                value={fields.state}
                error={errors.state}
                onChange={(e) => update("state", e.target.value)}
              >
                <option value="" disabled>
                  Choose a state
                </option>
                {NIGERIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </SelectField>
            </div>
          </fieldset>
        </div>

        <aside
          aria-labelledby="checkout-summary-title"
          className="flex flex-col gap-5 bg-surface p-6 lg:sticky lg:top-32 lg:p-8"
        >
          <Heading id="checkout-summary-title" as="h2" size="h5">
            Order summary
          </Heading>
          <ul className="flex flex-col gap-3 border-b pb-5 text-sm">
            {lines.map((line) => (
              <li key={lineKey(line)} className="flex justify-between gap-4">
                <span className="min-w-0">
                  <span className="font-medium">{line.product.name}</span>
                  <span className="block text-foreground/60">
                    Size {line.size} × {line.quantity}
                  </span>
                  {line.measurements ? (
                    <span className="block text-foreground/60">
                      {formatMeasurements(line.measurements)}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatPrice(line.product.price * line.quantity, currency)}
                </span>
              </li>
            ))}
          </ul>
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
                {delivery === null
                  ? "Choose a state"
                  : delivery === 0
                    ? "Free"
                    : formatPrice(delivery, currency)}
              </dd>
            </div>
          </dl>
          <div className="flex items-baseline justify-between gap-4 border-t pt-5">
            <span className="font-medium">Total</span>
            <span className="text-h4 font-medium tabular-nums">
              {formatPrice(total, currency)}
            </span>
          </div>

          {formError ? (
            <p
              role="alert"
              className="border border-foreground/10 bg-background p-3 text-sm font-medium"
            >
              {formError}
            </p>
          ) : null}

          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={pending} className="w-full">
              <Lock aria-hidden />
              {pending
                ? "Connecting to Paystack…"
                : `Pay ${formatPrice(total, currency)}`}
            </Button>
            <p className="text-center text-sm text-foreground/60">
              Secure payment by Paystack. Card, transfer or USSD.
            </p>
          </div>
          <Link
            href="/cart"
            className="text-center text-sm font-medium underline underline-offset-4"
          >
            Back to cart
          </Link>
        </aside>
      </form>
    </Section>
  );
}
