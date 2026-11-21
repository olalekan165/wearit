import { cn } from "@/lib/utils";

const base =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

const variants = {
  /** Main call to action: solid red. */
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  /** Quiet action on light backgrounds: outlined pill. */
  secondary:
    "border border-foreground/10 bg-background text-foreground hover:bg-foreground/5",
  /** High-contrast action: solid ink. */
  dark: "bg-foreground text-background hover:bg-foreground/85",
  /** Action placed on red or ink bands: solid white. */
  light: "bg-white text-ink hover:bg-white/85",
  /** Selected filter or tab: tinted red with red outline. */
  selected: "border border-primary bg-primary/10 text-primary",
  /** No chrome: icon toggles, carousel arrows. */
  ghost: "text-foreground hover:bg-foreground/5",
} as const;

const sizes = {
  /** Tabs, filters, chips (36px). */
  sm: "h-9 px-4 text-sm",
  /** Default (48px). */
  md: "h-12 px-6 text-base",
  /** Round icon buttons. */
  "icon-sm": "size-9",
  icon: "size-12 [&_svg]:size-5",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

/**
 * Class names for a button. Use with `<Link>` for navigation so links and
 * buttons share one look:
 *   <Link href="/products" className={buttonVariants()}>Shop now</Link>
 */
export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  );
}
