"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Check, Ruler, ShoppingBag, X } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { offersCustomSize, sizesFor } from "@/lib/products";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";

/**
 * Add-to-cart button over a product card's image. One-size products go
 * straight in; others open a size picker over the image first. Sits beside
 * the card's link, not inside it, so it stays a separate control.
 */
export function QuickAdd({ product }: { product: Product }) {
  const cart = useCart();
  const sizes = sizesFor(product.category.slug);
  const pickerId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);
  const [picking, setPicking] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  const atLimit = cart.quantityOf(product.slug) >= product.stock;

  // Show the tick briefly after adding.
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(null), 2000);
    return () => clearTimeout(timer);
  }, [added]);

  // Move focus to the first size when the picker opens.
  useEffect(() => {
    if (picking) sizesRef.current?.querySelector("button")?.focus();
  }, [picking]);

  function add(size: string) {
    cart.add(product.slug, size);
    setPicking(false);
    setAdded(size);
    buttonRef.current?.focus();
  }

  function close() {
    setPicking(false);
    buttonRef.current?.focus();
  }

  const label = atLimit
    ? `All available ${product.name} are in your cart`
    : `Add ${product.name} to cart`;

  return (
    // Matches the card image box; only the controls take pointer events.
    <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/5]">
      <Button
        ref={buttonRef}
        variant="light"
        size="icon-sm"
        aria-label={label}
        title={label}
        aria-expanded={sizes.length > 1 ? picking : undefined}
        aria-controls={sizes.length > 1 ? pickerId : undefined}
        disabled={atLimit}
        onClick={() =>
          sizes.length === 1 ? add(sizes[0]) : setPicking((open) => !open)
        }
        className={cn(
          "pointer-events-auto absolute top-2 right-2 shadow-sm hover:bg-primary hover:text-primary-foreground lg:top-3 lg:right-3",
          added && "bg-primary text-primary-foreground",
        )}
      >
        {added ? <Check aria-hidden /> : <ShoppingBag aria-hidden />}
      </Button>

      {picking ? (
        <div
          id={pickerId}
          role="group"
          aria-label={`Choose a size for ${product.name}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
          className="pointer-events-auto absolute inset-x-2 bottom-2 flex flex-col gap-2 bg-background/95 p-3 backdrop-blur lg:inset-x-3 lg:bottom-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium">Select size</p>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Close size picker"
              onClick={close}
              className="-my-2 -mr-2"
            >
              <X aria-hidden />
            </Button>
          </div>
          <div ref={sizesRef} className="flex flex-wrap gap-1.5">
            {sizes.map((size) => (
              <Button
                key={size}
                variant="secondary"
                size="sm"
                onClick={() => add(size)}
                className="h-8 min-w-10 px-2.5 text-xs"
              >
                {size}
              </Button>
            ))}
            {offersCustomSize(product.category.slug) ? (
              // Measurements need the full form on the product page.
              <Link
                href={`/products/${product.slug}`}
                className={buttonVariants({
                  variant: "secondary",
                  size: "sm",
                  className: "h-8 px-2.5 text-xs [&_svg]:size-3.5",
                })}
              >
                <Ruler aria-hidden />
                Custom
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <span className="sr-only" role="status">
        {added ? `Added ${product.name}, size ${added}, to your cart.` : ""}
      </span>
    </div>
  );
}
