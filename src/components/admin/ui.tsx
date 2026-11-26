import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Ruler,
  Search,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
  const className = "flex flex-col gap-1 rounded-2xl bg-background p-5";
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

/** White card on the admin's grey canvas. */
export function Panel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("rounded-2xl bg-background", className)} {...props} />
  );
}

/**
 * Scrollable table inside a Panel. Rows are divided by inset hairlines.
 * `relative` keeps sr-only children from overflowing.
 */
export function DataTable({
  caption,
  children,
  className,
  footer,
  minWidth = "min-w-[44rem]",
}: {
  caption: string;
  children: React.ReactNode;
  className?: string;
  /** Pagination or a count, below the rows. */
  footer?: React.ReactNode;
  /** Narrower tables (e.g. in a dashboard column) can lower this. */
  minWidth?: string;
}) {
  return (
    <Panel className={cn("relative px-2 pb-2 sm:px-4", className)}>
      <div className="relative overflow-x-auto">
        <table
          className={cn("w-full border-collapse text-left text-sm", minWidth)}
        >
          <caption className="sr-only">{caption}</caption>
          {children}
        </table>
      </div>
      {footer}
    </Panel>
  );
}

export function Th({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-foreground/10 px-3 pt-5 pb-4 font-medium whitespace-nowrap text-foreground/60",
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
        "border-b border-foreground/10 px-3 py-4 align-middle",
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
  new: "tint",
  in_production: "outline",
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

/** Page numbers around the current one, with gaps: 1 … 4 5 6 … 20. */
function pageList(page: number, pages: number) {
  const wanted = new Set([1, pages, page - 1, page, page + 1]);
  const list: (number | "gap")[] = [];
  for (let p = 1; p <= pages; p++) {
    if (!wanted.has(p)) continue;
    const last = list.at(-1);
    if (typeof last === "number" && p - last > 1) list.push("gap");
    list.push(p);
  }
  return list;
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
  const item =
    "grid size-9 place-items-center rounded-full text-sm tabular-nums transition-colors [&_svg]:size-4";
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1 pt-6 pb-4"
    >
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          aria-label="Previous page"
          className={cn(item, "hover:bg-foreground/5")}
        >
          <ChevronLeft aria-hidden />
        </Link>
      ) : (
        <span className={cn(item, "text-foreground/25")} aria-hidden>
          <ChevronLeft />
        </span>
      )}
      {pageList(page, pages).map((p, i) =>
        p === "gap" ? (
          <span
            key={`gap-${i}`}
            aria-hidden
            className={cn(item, "text-foreground/40")}
          >
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-label={`Page ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              item,
              p === page
                ? "bg-primary/10 font-medium text-primary"
                : "text-foreground/60 hover:bg-foreground/5 hover:text-foreground",
            )}
          >
            {p}
          </Link>
        ),
      )}
      {page < pages ? (
        <Link
          href={href(page + 1)}
          aria-label="Next page"
          className={cn(item, "hover:bg-foreground/5")}
        >
          <ChevronRight aria-hidden />
        </Link>
      ) : (
        <span className={cn(item, "text-foreground/25")} aria-hidden>
          <ChevronRight />
        </span>
      )}
    </nav>
  );
}

/**
 * Pill tabs in a grey track, as links so the choice lives in the URL.
 * Scrolls sideways on narrow screens.
 */
export function SegmentedTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: {
    href: string;
    label: string;
    active: boolean;
    count?: number;
  }[];
}) {
  return (
    <Panel className="mb-3 p-3">
      <nav aria-label={label} className="relative overflow-x-auto">
        <ul className="mx-auto flex w-max gap-1 rounded-full bg-surface p-1">
          {tabs.map((tab) => (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={tab.active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap transition-colors",
                  tab.active
                    ? "bg-background font-medium text-foreground shadow-sm"
                    : "text-foreground/60 hover:text-foreground",
                )}
              >
                {tab.label}
                {tab.count !== undefined ? (
                  <span className="text-xs text-foreground/50 tabular-nums">
                    {tab.count}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Panel>
  );
}

/** Card row above a table: search and filters on the left, actions on the right. */
export function Toolbar({
  children,
  actions,
}: {
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <Panel className="mb-3 flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {children}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </Panel>
  );
}

/** Grey pill search box. Submits with Enter as a GET form. */
export function SearchBox({
  name = "q",
  defaultValue,
  placeholder,
  label,
  hidden,
}: {
  name?: string;
  defaultValue?: string;
  placeholder: string;
  label: string;
  /** Other query params to keep when searching. */
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form role="search" className="w-full sm:w-72">
      {Object.entries(hidden ?? {}).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <label className="relative block">
        <span className="sr-only">{label}</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-foreground/50"
        />
        <input
          name={name}
          type="search"
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="h-10 w-full rounded-full bg-surface pr-4 pl-11 text-sm placeholder:text-foreground/50 focus:bg-background focus:outline-2 focus:outline-primary"
        />
      </label>
    </form>
  );
}

/**
 * "Filter" pill that opens a panel of options. A native <details>, so it
 * works without JavaScript; the badge shows how many filters are on.
 */
export function FilterMenu({
  active,
  children,
}: {
  active: number;
  children: React.ReactNode;
}) {
  return (
    <details className="group relative">
      <summary
        className={cn(
          "inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-full px-4 text-sm transition-colors [&::-webkit-details-marker]:hidden",
          active > 0
            ? "bg-primary/10 font-medium text-primary"
            : "bg-surface text-foreground/70 hover:text-foreground",
        )}
      >
        <ListFilter aria-hidden className="size-4" />
        Filter
        {active > 0 ? (
          <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground tabular-nums">
            {active}
          </span>
        ) : null}
      </summary>
      <div className="absolute top-full left-0 z-20 mt-2 flex w-72 max-w-[calc(100vw-3rem)] flex-col gap-4 rounded-2xl border border-foreground/10 bg-background p-4 shadow-lg">
        {children}
      </div>
    </details>
  );
}

/** A labelled group of filter chips inside FilterMenu. */
export function FilterGroup({
  label,
  options,
}: {
  label: string;
  options: { label: string; href: string; active: boolean }[];
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-xs font-medium tracking-wide text-foreground/60 uppercase">
        {label}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <Link
            key={o.label}
            href={o.href}
            aria-pressed={o.active}
            className={cn(
              "inline-flex h-8 items-center rounded-full border px-3 text-sm transition-colors",
              o.active
                ? "border-primary bg-primary/10 text-primary"
                : "border-foreground/10 hover:bg-foreground/5",
            )}
          >
            {o.label}
          </Link>
        ))}
      </div>
    </fieldset>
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
