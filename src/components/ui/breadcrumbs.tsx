import { ChevronRight } from "lucide-react";

import { TextLink } from "@/components/ui/text-link";
import { cn } from "@/lib/utils";

/** Trail of links; the last item is the current page and isn't a link. */
export function Breadcrumbs({
  items,
  className,
}: {
  items: { label: string; href?: string }[];
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={cn("text-sm", className)}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-2">
              {item.href && !last ? (
                <TextLink variant="nav" href={item.href}>
                  {item.label}
                </TextLink>
              ) : (
                <span aria-current={last ? "page" : undefined}>
                  {item.label}
                </span>
              )}
              {last ? null : (
                <ChevronRight
                  aria-hidden
                  className="size-3.5 text-foreground/40"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
