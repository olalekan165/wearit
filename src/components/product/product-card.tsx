import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { cn, formatPrice } from "@/lib/utils";
import type { Product } from "@/types/product";

export function ProductCard({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const [image] = product.images;
  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0;

  return (
    <article className={cn("group flex flex-col gap-3", className)}>
      <div className="relative aspect-square overflow-hidden bg-surface">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {discount > 0 ? (
          <Badge className="absolute top-3 left-3">{discount}% off</Badge>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="truncate font-accent text-xl">{product.name}</h3>
        <p className="flex items-baseline gap-2 text-sm">
          <span className="font-medium">
            {formatPrice(product.price, product.currency)}
          </span>
          {product.compareAtPrice ? (
            <s className="text-foreground/60">
              <span className="sr-only">Was </span>
              {formatPrice(product.compareAtPrice, product.currency)}
            </s>
          ) : null}
        </p>
      </div>
    </article>
  );
}
