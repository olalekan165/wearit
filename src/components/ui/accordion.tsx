import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

/** Stack of disclosure rows separated by hairlines. */
export function Accordion({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn("border-t", className)} {...props} />;
}

const titleSizes = {
  /** Section-level rows, e.g. the homepage FAQ. */
  md: "py-5 text-h5",
  /** Compact rows inside a panel, e.g. product details. */
  sm: "py-4 text-base",
} as const;

/**
 * One row: native <details>/<summary>, so it works without JavaScript and is
 * keyboard and screen-reader accessible by default. The plus turns into a
 * cross when open.
 */
export function AccordionItem({
  title,
  size = "md",
  defaultOpen,
  className,
  children,
}: {
  title: React.ReactNode;
  size?: keyof typeof titleSizes;
  defaultOpen?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className={cn("group border-b", className)}>
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden",
          titleSizes[size],
        )}
      >
        {title}
        <Plus
          aria-hidden
          className="size-5 shrink-0 transition-transform group-open:rotate-45"
        />
      </summary>
      <div
        className={cn(
          "max-w-prose text-foreground/60",
          size === "md" ? "pb-5" : "pb-4 text-sm",
        )}
      >
        {children}
      </div>
    </details>
  );
}
