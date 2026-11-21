import Link from "next/link";

import { cn } from "@/lib/utils";

const variants = {
  /** Inline link in running copy: always underlined. */
  inline:
    "underline decoration-foreground/30 underline-offset-4 hover:text-primary hover:decoration-primary",
  /** Navigation and footer lists: muted, colour change on hover. */
  nav: "text-foreground/60 hover:text-foreground",
} as const;

export function TextLink({
  variant = "inline",
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: keyof typeof variants }) {
  return (
    <Link
      className={cn("transition-colors", variants[variant], className)}
      {...props}
    />
  );
}
