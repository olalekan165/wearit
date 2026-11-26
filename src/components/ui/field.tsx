"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

import { inputClass } from "./input-styles";

type FieldShell = {
  label: React.ReactNode;
  error?: string;
  /** Short help under the label, e.g. a format. */
  hint?: React.ReactNode;
  className?: string;
};

/** Label, control, hint and error wired together for screen readers. */
function Shell({
  label,
  error,
  hint,
  className,
  children,
}: FieldShell & {
  children: (ids: { id: string; describedBy?: string }) => React.ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="-mt-1 text-sm text-foreground/60">
          {hint}
        </p>
      ) : null}
      {children({ id, describedBy })}
      {error ? (
        <p id={errorId} className="text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Labelled pill text input. Takes every native <input> prop. */
export function Field({
  label,
  error,
  hint,
  className,
  type = "text",
  ...props
}: FieldShell & Omit<React.ComponentProps<"input">, "className">) {
  return (
    <Shell label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy }) => (
        <input
          id={id}
          type={type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClass(error)}
          {...props}
        />
      )}
    </Shell>
  );
}

/** Labelled pill select with a chevron. Pass <option>s as children. */
export function SelectField({
  label,
  error,
  hint,
  className,
  children,
  ...props
}: FieldShell & Omit<React.ComponentProps<"select">, "className">) {
  return (
    <Shell label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy }) => (
        <div className="relative">
          <select
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={inputClass(
              error,
              cn(
                "cursor-pointer appearance-none pr-11",
                !props.value && !props.defaultValue && "text-foreground/60",
              ),
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2"
          />
        </div>
      )}
    </Shell>
  );
}

/** Labelled multi-line input. Rounded rather than pill, since it grows. */
export function TextareaField({
  label,
  error,
  hint,
  className,
  rows = 4,
  ...props
}: FieldShell & Omit<React.ComponentProps<"textarea">, "className">) {
  return (
    <Shell label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy }) => (
        <textarea
          id={id}
          rows={rows}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "w-full rounded-3xl border bg-background px-5 py-3 text-base placeholder:text-foreground/40",
            error ? "border-primary" : "border-foreground/10",
          )}
          {...props}
        />
      )}
    </Shell>
  );
}
