import Link from "next/link";
import { ChevronLeft, ChevronRight, Ruler } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { FULFILMENT_LABELS, type FulfilmentStatus } from "@/lib/fulfilment";
import { LOW_STOCK_THRESHOLD } from "@/lib/products";
import { cn } from "@/lib/utils";

/** Server-safe admin primitives (no hooks). */

export function AdminPageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        {back ? (
          <Link
            href={back.href}
            className="inline-flex w-fit items-center gap-1 text-sm text-foreground/60 hover:text-foreground"
          >
            <ChevronLeft aria-hidden className="size-4" />
            {back.label}
          </Link>
        ) : null}
        <Heading as="h1" size="h3" className="break-words">
          {title}
        </Heading>
        {description ? (
          <p className="text-foreground/60">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

export function StatTile({
  label,
  value,
  hint,
  href,
  emphasis,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  href?: string;
  /** Draws the eye, e.g. orders needing attention. */
  emphasis?: boolean;
}) {
  const body = (
    <>
      <span className="text-sm text-foreground/60">{label}</span>
      <span
        className={cn(
          "text-h4 font-medium tabular-nums",
          emphasis && "text-primary",
        )}
      >
        {value}
      </span>
      {hint ? <span className="text-sm text-foreground/60">{hint}</span> : null}
    </>
  );
  const className =
    "flex flex-col gap-1 border border-foreground/10 bg-background p-5";
  return href ? (
    <Link
      href={href}
      className={cn(className, "transition-colors hover:bg-foreground/5")}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Scrollable table frame. `relative` keeps sr-only children from overflowing. */
export function DataTable({
  caption,
  children,
  className,
}: {
  caption: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-x-auto border border-foreground/10",
        className,
      )}
    >
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function Th({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-foreground/10 bg-surface px-4 py-3 font-medium whitespace-nowrap text-foreground/70",
        className,
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      className={cn(
        "border-b border-foreground/10 px-4 py-3 align-middle",
        className,
      )}
      {...props}
    />
  );
}

export function EmptyRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-4 py-12 text-center text-foreground/60"
      >
        {children}
      </td>
    </tr>
  );
}

const tone = {
  strong: "bg-foreground text-background",
  primary: "bg-primary text-primary-foreground",
  tint: "bg-primary/10 text-primary",
  muted: "bg-foreground/5 text-foreground/70",
  outline: "border border-foreground/15 bg-transparent text-foreground",
} as const;

export function StatusBadge({
  tone: t = "muted",
  className,
  ...props
}: React.ComponentProps<"span"> & { tone?: keyof typeof tone }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 border-0 px-2.5 whitespace-nowrap",
        tone[t],
        className,
      )}
      {...props}
    />
  );
}

const fulfilmentTone: Record<FulfilmentStatus, keyof typeof tone> = {
  new: "primary",
  in_production: "tint",
  ready: "strong",
  shipped: "outline",
  delivered: "muted",
  cancelled: "muted",
};

export function FulfilmentBadge({ status }: { status: FulfilmentStatus }) {
  return (
    <StatusBadge tone={fulfilmentTone[status]}>
      {FULFILMENT_LABELS[status]}
    </StatusBadge>
  );
}

const PAYMENT_LABELS = {
  pending: "Awaiting payment",
  paid: "Paid",
  failed: "Payment failed",
  abandoned: "Abandoned",
} as const;

export function PaymentBadge({
  status,
}: {
  status: keyof typeof PAYMENT_LABELS;
}) {
  return (
    <StatusBadge tone={status === "paid" ? "outline" : "muted"}>
      {PAYMENT_LABELS[status]}
    </StatusBadge>
  );
}

/** Order stage for paid orders; payment state otherwise. */
export function OrderStateBadge({
  status,
  fulfilmentStatus,
}: {
  status: keyof typeof PAYMENT_LABELS;
  fulfilmentStatus: FulfilmentStatus;
}) {
  return status === "paid" ? (
    <FulfilmentBadge status={fulfilmentStatus} />
  ) : (
    <PaymentBadge status={status} />
  );
}

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <StatusBadge tone="primary">Sold out</StatusBadge>;
  if (stock <= LOW_STOCK_THRESHOLD)
    return <StatusBadge tone="tint">{stock} left</StatusBadge>;
  return <StatusBadge tone="muted">{stock} in stock</StatusBadge>;
}

export function Pagination({
  page,
  pageSize,
  total,
  href,
}: {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const link = buttonVariants({ variant: "secondary", size: "sm" });
  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-between gap-4 text-sm"
    >
      <p className="text-foreground/60">
        Page {page} of {pages}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className={link}>
            <ChevronLeft aria-hidden />
            Previous
          </Link>
        ) : null}
        {page < pages ? (
          <Link href={href(page + 1)} className={link}>
            Next
            <ChevronRight aria-hidden />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/** "25 Nov 2026, 14:05" in Lagos time; dates come from the server. */
export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(date);
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeZone: "Africa/Lagos",
  }).format(date);
}

/** Marks orders with a made-to-measure line. */
export function CustomTag() {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full border border-primary/30 px-2.5 text-xs font-medium whitespace-nowrap text-primary [&_svg]:size-3">
      <Ruler aria-hidden />
      Custom
    </span>
  );
}
