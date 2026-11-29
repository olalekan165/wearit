import Image from "next/image";
import Link from "next/link";

import { QuickAdd } from "@/components/product/quick-add";
import { Badge } from "@/components/ui/badge";
import { discountPercent, stockStatus } from "@/lib/products";
import { cn, formatPrice } from "@/lib/utils";
import type { Product } from "@/types/product";

export function ProductCard({
  product,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  preload = false,
  className,
}: {
  product: Product;
  /** `next/image` sizes; match it to the grid the card sits in. */
  sizes?: string;
  /** Load eagerly; use for cards in the first visible row. */
  preload?: boolean;
  className?: string;
}) {
  const { image } = product;
  const discount = discountPercent(product);
  const soldOut = stockStatus(product) === "sold-out";

  return (
    <article className={cn("relative", className)}>
      <Link
        href={`/products/${product.slug}`}
        className="group flex flex-col gap-3 lg:gap-4"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-surface">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes={sizes}
            preload={preload}
            className={cn(
              "object-cover transition-transform duration-500 group-hover:scale-105",
              soldOut && "opacity-60",
            )}
          />
          {soldOut ? (
            <Badge
              variant="neutral"
              className="absolute top-2 left-2 lg:top-3 lg:left-3"
            >
              Sold out
            </Badge>
          ) : discount > 0 ? (
            <Badge className="absolute top-2 left-2 lg:top-3 lg:left-3">
              −{discount}%
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-col gap-1 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-xs text-foreground/60">
              {product.category.name}
            </p>
            <h3 className="text-sm font-medium decoration-foreground/30 underline-offset-4 group-hover:underline lg:truncate lg:text-base">
              {product.name}
            </h3>
          </div>
          <p className="flex shrink-0 items-baseline gap-2 text-sm lg:flex-col lg:items-end lg:gap-0.5 lg:pt-4 lg:text-base">
            <span className="font-medium">
              {formatPrice(product.price, product.currency)}
            </span>
            {product.compareAtPrice ? (
              <s className="text-xs text-foreground/60 lg:text-sm">
                <span className="sr-only">Was </span>
                {formatPrice(product.compareAtPrice, product.currency)}
              </s>
            ) : null}
          </p>
        </div>
      </Link>
      {soldOut ? null : <QuickAdd product={product} />}
    </article>
  );
}
