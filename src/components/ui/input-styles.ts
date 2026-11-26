import { cn } from "@/lib/utils";

/**
 * Pill input styles shared by text inputs and selects. A plain module (not
 * "use client") so server components can call it too.
 */
export function inputClass(error?: unknown, className?: string) {
  return cn(
    "h-12 w-full rounded-full border bg-background px-5 text-base placeholder:text-foreground/40 disabled:opacity-60",
    error ? "border-primary" : "border-foreground/10",
    className,
  );
}
