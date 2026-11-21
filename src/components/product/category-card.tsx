import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@/types/product";

/**
 * Image-led category link: product count top-left, arrow top-right,
 * category name bottom-left. `selected` marks the active filter on /products.
 */
export function CategoryCard({
  href,
  title,
  count,
  image,
  selected = false,
  scroll,
  sizes = "(min-width: 768px) 25vw, 50vw",
  className,
}: {
  href: string;
  title: string;
  count: number;
  image: ProductImage;
  selected?: boolean;
  /** Passed to `<Link>`; false keeps the scroll position when filtering. */
  scroll?: boolean;
  sizes?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      scroll={scroll}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "group relative flex aspect-[3/4] flex-col justify-between overflow-hidden bg-ink p-4 text-ink-foreground lg:p-5",
        className,
      )}
    >
      <Image
        src={image.src}
        alt=""
        fill
        sizes={sizes}
        className="object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
      />
      <span className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-black/40" />
      <span className="relative flex items-start justify-between gap-2">
        <span className="pt-1.5 text-sm text-white/85">
          {count} {count === 1 ? "product" : "products"}
        </span>
        <span
          className={buttonVariants({
            variant: "light",
            size: "icon-sm",
            className: cn(
              "group-hover:bg-primary group-hover:text-white",
              selected && "bg-primary text-white",
            ),
          })}
        >
          <ArrowUpRight aria-hidden />
        </span>
      </span>
      <span className="relative text-h4 font-medium">{title}</span>
      {selected ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 ring-4 ring-primary ring-inset"
        />
      ) : null}
    </Link>
  );
}
