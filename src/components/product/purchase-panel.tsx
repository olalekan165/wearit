"use client";

import { useId, useState } from "react";
import { ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { StockStatus } from "@/lib/products";
import { cn } from "@/lib/utils";

const stockCopy: Record<StockStatus, (stock: number) => string> = {
  "in-stock": () => "In stock, ready to ship",
  "low-stock": (n) => `Only ${n} left`,
  "sold-out": () => "Sold out",
};

/**
 * Size choice, stock state and the add-to-cart action. The cart isn't built
 * yet, so the button stays disabled and says so.
 */
export function PurchasePanel({
  sizes,
  status,
  stock,
}: {
  sizes: string[];
  status: StockStatus;
  stock: number;
}) {
  const labelId = useId();
  const noteId = useId();
  const singleSize = sizes.length === 1;
  const [size, setSize] = useState<string | null>(singleSize ? sizes[0] : null);
  const soldOut = status === "sold-out";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <p id={labelId} className="text-sm font-medium">
            Size
            {size ? (
              <span className="font-normal text-foreground/60">: {size}</span>
            ) : null}
          </p>
        </div>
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
              onClick={() => setSize(s)}
              className={cn(!singleSize && "min-w-14")}
            >
              {s}
            </Button>
          ))}
        </div>
      </div>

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
          disabled
          aria-describedby={noteId}
          className="w-full disabled:opacity-60"
        >
          <ShoppingBag aria-hidden />
          {soldOut ? "Sold out" : "Add to cart"}
        </Button>
        <p id={noteId} className="text-center text-sm text-foreground/60">
          {soldOut
            ? "This piece is out of stock right now."
            : "Online checkout is coming soon."}
        </p>
      </div>
    </div>
  );
}
