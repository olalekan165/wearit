"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type TabOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
};

/**
 * Row of pill toggles for picking one category. Scrolls sideways on small
 * screens, bleeding to the container edge so the last pill isn't clipped.
 */
export function CategoryTabs<T extends string>({
  options,
  value,
  onChange,
  label = "Filter by category",
  className,
}: {
  options: TabOption<T>[];
  value: T;
  onChange?: (value: T) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "-mx-5 flex gap-2 overflow-x-auto px-5 md:-mx-8 md:px-8 lg:mx-0 lg:px-0",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Button
            key={option.value}
            size="sm"
            variant={selected ? "selected" : "secondary"}
            aria-pressed={selected}
            onClick={() => onChange?.(option.value)}
          >
            {option.label}
            {option.count !== undefined ? (
              <span
                className={cn(
                  "text-xs tabular-nums",
                  selected ? "text-primary/70" : "text-foreground/40",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </Button>
        );
      })}
    </div>
  );
}
