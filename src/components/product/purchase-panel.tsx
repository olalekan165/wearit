"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Ruler, ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import {
  CUSTOM_SIZE,
  EMPTY_MEASUREMENTS,
  MEASUREMENT_FIELDS,
  parseMeasurements,
  type MeasurementErrors,
  type MeasurementKey,
} from "@/lib/measurements";
import type { StockStatus } from "@/lib/products";
import { cn } from "@/lib/utils";

const stockCopy: Record<StockStatus, (stock: number) => string> = {
  "in-stock": () => "In stock, ready to ship",
  "low-stock": (n) => `Only ${n} left`,
  "sold-out": () => "Sold out",
};

type Note = "choose-size" | "check-measurements" | "added" | null;

/**
 * Size choice (a standard size, or "Custom" with the shopper's measurements),
 * stock state and add to cart. The cart can't hold more units of a product
 * (across sizes) than are in stock.
 */
export function PurchasePanel({
  slug,
  sizes,
  customSize,
  status,
  stock,
}: {
  slug: string;
  sizes: string[];
  /** Offer made-to-measure alongside the standard sizes. */
  customSize: boolean;
  status: StockStatus;
  stock: number;
}) {
  const labelId = useId();
  const noteId = useId();
  const cart = useCart();
  const inCart = cart.quantityOf(slug);
  const atLimit = inCart >= stock;
  const [note, setNote] = useState<Note>(null);
  const singleSize = sizes.length === 1 && !customSize;
  const [size, setSize] = useState<string | null>(singleSize ? sizes[0] : null);
  const [measurements, setMeasurements] = useState(EMPTY_MEASUREMENTS);
  const [errors, setErrors] = useState<MeasurementErrors>({});
  const formRef = useRef<HTMLFieldSetElement>(null);
  const soldOut = status === "sold-out";
  const custom = size === CUSTOM_SIZE;

  function choose(next: string) {
    setSize(next);
    if (note === "choose-size") setNote(null);
  }

  function updateMeasurement(key: MeasurementKey, value: string) {
    setMeasurements((m) => ({ ...m, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (note === "added") setNote(null);
  }

  function addToCart() {
    if (!size) return setNote("choose-size");
    if (!custom) {
      cart.add(slug, size);
      return setNote("added");
    }
    const parsed = parseMeasurements(measurements);
    if (!parsed.ok) {
      // Render the errors now so focus can move to the first one.
      flushSync(() => {
        setErrors(parsed.errors);
        setNote("check-measurements");
      });
      formRef.current
        ?.querySelector<HTMLInputElement>("[aria-invalid=true]")
        ?.focus();
      return;
    }
    setErrors({});
    cart.add(slug, CUSTOM_SIZE, 1, parsed.value);
    setNote("added");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p id={labelId} className="text-sm font-medium">
          Size
          {size ? (
            <span className="font-normal text-foreground/60">: {size}</span>
          ) : null}
        </p>
        <div
          role="group"
          aria-labelledby={labelId}
          className="flex flex-wrap gap-2"
        >
          {sizes.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={size === s ? "selected" : "secondary"}
              aria-pressed={size === s}
              disabled={soldOut}
              onClick={() => choose(s)}
              className={cn(!singleSize && "min-w-14")}
            >
              {s}
            </Button>
          ))}
          {customSize ? (
            <Button
              size="sm"
              variant={custom ? "selected" : "secondary"}
              aria-pressed={custom}
              disabled={soldOut}
              onClick={() => choose(CUSTOM_SIZE)}
            >
              <Ruler aria-hidden />
              Custom
            </Button>
          ) : null}
        </div>
      </div>

      {custom && !soldOut ? (
        <fieldset
          ref={formRef}
          className="flex flex-col gap-4 border border-foreground/10 p-5"
        >
          <legend className="sr-only">Your measurements, in inches</legend>
          <div className="flex flex-col gap-1">
            <p aria-hidden className="font-medium">
              Your measurements{" "}
              <span className="font-normal text-foreground/60">(inches)</span>
            </p>
            <p className="text-sm text-foreground/60">
              Measure over light clothing with the tape snug, not tight. Take
              your height without shoes. We make the piece to these.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            {MEASUREMENT_FIELDS.map((field) => (
              <MeasurementInput
                key={field.key}
                label={field.label}
                value={measurements[field.key]}
                error={errors[field.key]}
                onChange={(value) => updateMeasurement(field.key, value)}
                className={cn(field.key === "length" && "col-span-2")}
              />
            ))}
          </div>
        </fieldset>
      ) : null}

      <p className="flex items-center gap-2 text-sm font-medium">
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            status === "in-stock" && "bg-foreground",
            status === "low-stock" && "bg-primary",
            status === "sold-out" && "bg-foreground/30",
          )}
        />
        <span className={cn(soldOut && "text-foreground/60")}>
          {stockCopy[status](stock)}
        </span>
      </p>

      <div className="flex flex-col gap-2">
        <Button
          disabled={soldOut || atLimit}
          aria-describedby={noteId}
          className="w-full disabled:opacity-60"
          onClick={addToCart}
        >
          <ShoppingBag aria-hidden />
          {soldOut ? "Sold out" : atLimit ? "All in your cart" : "Add to cart"}
        </Button>
        <p
          id={noteId}
          role="status"
          className={cn(
            "min-h-5 text-center text-sm",
            note === "choose-size" || note === "check-measurements"
              ? "font-medium text-foreground"
              : "text-foreground/60",
          )}
        >
          {soldOut ? (
            "This piece is out of stock right now."
          ) : note === "choose-size" ? (
            "Choose a size first."
          ) : note === "check-measurements" ? (
            "Check the measurements marked above."
          ) : note === "added" ? (
            <>
              Added to your cart.{" "}
              <Link
                href="/cart"
                className="font-medium text-foreground underline underline-offset-4"
              >
                View cart
              </Link>
            </>
          ) : atLimit ? (
            `You have all ${stock} in your cart.`
          ) : null}
        </p>
      </div>
    </div>
  );
}

function MeasurementInput({
  label,
  value,
  error,
  onChange,
  className,
}: {
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          value={value}
          inputMode="decimal"
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "h-11 w-full rounded-full border bg-background pr-11 pl-4 text-base tabular-nums",
            error ? "border-primary" : "border-foreground/10",
          )}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-foreground/60"
        >
          in
        </span>
      </div>
      {error ? (
        <p id={errorId} className="text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
