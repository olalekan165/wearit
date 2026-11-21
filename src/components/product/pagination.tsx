"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Prev / numbered pages / next. Numbers are zero-padded pills; the current
 * page uses the `selected` button style and `aria-current`.
 */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  summary,
  label = "Pagination",
  className,
}: {
  page: number;
  pageCount: number;
  onPageChange?: (page: number) => void;
  /** Short status under the numbers, e.g. "1–12 of 25". */
  summary?: React.ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn("flex items-center justify-between gap-4", className)}
    >
      <Button
        variant="secondary"
        size="icon"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange?.(page - 1)}
      >
        <ArrowLeft aria-hidden />
      </Button>
      <div className="flex flex-col items-center gap-3">
        <ol className="flex gap-2">
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
            <li key={n}>
              <Button
                size="icon-sm"
                variant={n === page ? "selected" : "secondary"}
                aria-current={n === page ? "page" : undefined}
                aria-label={`Page ${n}`}
                onClick={() => onPageChange?.(n)}
                className="text-sm tabular-nums"
              >
                {String(n).padStart(2, "0")}
              </Button>
            </li>
          ))}
        </ol>
        {summary ? (
          <p className="text-sm text-foreground/60">{summary}</p>
        ) : null}
      </div>
      <Button
        size="icon"
        aria-label="Next page"
        disabled={page >= pageCount}
        onClick={() => onPageChange?.(page + 1)}
      >
        <ArrowRight aria-hidden />
      </Button>
    </nav>
  );
}
