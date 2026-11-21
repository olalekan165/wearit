import { cn } from "@/lib/utils";

const variants = {
  /** Offers and discounts on product imagery. */
  primary: "bg-primary text-primary-foreground",
  /** Neutral tags (category, status). */
  neutral: "bg-background text-foreground",
  outline: "border border-foreground/10 text-foreground",
} as const;

/** Small pill label, e.g. "20% off" pinned to a product image. */
export function Badge({
  variant = "primary",
  className,
  ...props
}: React.ComponentProps<"span"> & { variant?: keyof typeof variants }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-3 text-xs font-medium",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
