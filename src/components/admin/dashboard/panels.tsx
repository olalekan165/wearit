import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";

import { Panel } from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import { cn, formatPrice } from "@/lib/utils";

/** Server-safe dashboard pieces (no hooks). */

export function Card({
  title,
  subtitle,
  aside,
  className,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Panel className={cn("flex min-w-0 flex-col gap-5 p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <Heading as="h2" size="h6" className="text-foreground/70">
            {title}
          </Heading>
          {subtitle ? (
            <p className="text-sm text-foreground/60">{subtitle}</p>
          ) : null}
        </div>
        {aside}
      </div>
      {children}
    </Panel>
  );
}

/** Percentage change, or null when there's nothing to compare against. */
export function change(now: number, prev: number) {
  if (prev === 0) return now === 0 ? 0 : null;
  return Math.round(((now - prev) / prev) * 100);
}

/**
 * "+38%" pill. `goodWhen` decides the tone: a rise in abandonment is bad.
 * The arrow and sign carry direction, so colour is never the only cue.
 */
export function Delta({
  value,
  goodWhen = "up",
  unit = "%",
}: {
  value: number | null;
  goodWhen?: "up" | "down";
  unit?: string;
}) {
  if (value === null)
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-foreground/5 px-2.5 text-xs font-medium text-foreground/70">
        New
      </span>
    );
  const good = value === 0 || value > 0 === (goodWhen === "up");
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-0.5 rounded-full px-2 text-xs font-medium tabular-nums [&_svg]:size-3",
        good
          ? "bg-foreground/5 text-foreground/70"
          : "bg-primary/10 text-primary",
      )}
    >
      {value > 0 ? <ArrowUp aria-hidden /> : null}
      {value < 0 ? <ArrowDown aria-hidden /> : null}
      {value > 0 ? "+" : ""}
      {value}
      {unit}
    </span>
  );
}

export function KpiTile({
  label,
  value,
  delta,
  goodWhen,
  unit,
  note,
  href,
  className: extra,
}: {
  label: string;
  value: React.ReactNode;
  delta: number | null;
  goodWhen?: "up" | "down";
  unit?: string;
  note: string;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0 text-sm text-foreground/60">{label}</span>
        <Delta value={delta} goodWhen={goodWhen} unit={unit} />
      </span>
      <span className="text-h4 font-medium tracking-tight tabular-nums">
        {value}
      </span>
      <span className="text-sm text-foreground/60">{note}</span>
    </>
  );
  const className = cn(
    "flex min-w-0 flex-col gap-3 rounded-2xl bg-background p-4 sm:p-5",
    extra,
  );
  return href ? (
    <Link
      href={href}
      className={cn(className, "transition-colors hover:bg-background/70")}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Words for a change, e.g. "Up 38% on the previous 7 days". */
export function changeNote(delta: number | null, days: number, unit = "%") {
  const period = `the previous ${days} days`;
  if (delta === null) return `Nothing in ${period}`;
  if (delta === 0) return `Same as ${period}`;
  return `${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)}${unit === "%" ? "%" : ` ${unit.trim()}`} on ${period}`;
}

/** Columns that each fill to a share of the first step. */
export function Funnel({
  steps,
}: {
  steps: { label: string; count: number }[];
}) {
  const base = steps[0]?.count ?? 0;
  return (
    <ol className="grid grid-cols-4 gap-3">
      {steps.map((step) => {
        const pct = base === 0 ? 0 : Math.round((step.count / base) * 100);
        return (
          <li key={step.label} className="flex min-w-0 flex-col gap-2">
            <span className="text-sm font-medium tabular-nums">{pct}%</span>
            <span
              className="relative block h-40 w-full max-w-12 overflow-hidden rounded-t bg-foreground/5"
              title={`${step.label}: ${step.count} (${pct}%)`}
            >
              <span
                className="absolute inset-x-0 bottom-0 rounded-t bg-primary"
                style={{ height: `${pct}%` }}
              />
            </span>
            <span className="truncate text-sm text-foreground/60">
              {step.label}
            </span>
            <span className="-mt-1.5 font-medium tabular-nums">
              {step.count.toLocaleString("en-NG")}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Half-circle meter for one share, e.g. orders delivered. */
export function Meter({
  value,
  total,
  label,
}: {
  value: number;
  total: number;
  label: string;
}) {
  const pct = total === 0 ? 0 : Math.round((value / total) * 100);
  return (
    <div className="relative mx-auto w-full max-w-60">
      <svg viewBox="0 0 200 110" className="w-full" aria-hidden>
        <path
          d="M 15 100 A 85 85 0 0 1 185 100"
          fill="none"
          strokeWidth={12}
          strokeLinecap="round"
          className="stroke-foreground/10"
        />
        {pct > 0 ? (
          <path
            d="M 15 100 A 85 85 0 0 1 185 100"
            fill="none"
            strokeWidth={12}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${pct} 100`}
            className="stroke-primary"
          />
        ) : null}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="text-h3 font-medium tabular-nums">{pct}%</span>
        <span className="text-sm text-foreground/60">{label}</span>
      </div>
    </div>
  );
}

/** Ranked horizontal bars: one hue, length is the only encoding. */
export function RankedBars({
  rows,
}: {
  rows: { name: string; revenue: number; units: number }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  const total = rows.reduce((n, r) => n + r.revenue, 0);
  return (
    <ul className="flex flex-col gap-4">
      {rows.map((r) => {
        const share = total === 0 ? 0 : Math.round((r.revenue / total) * 100);
        return (
          <li
            key={r.name}
            className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm"
          >
            <span className="truncate">{r.name}</span>
            <span
              className="block h-2 overflow-hidden rounded-full bg-foreground/5"
              title={`${r.name}: ${formatPrice(r.revenue)}, ${r.units} sold, ${share}% of sales`}
            >
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${(r.revenue / max) * 100}%` }}
              />
            </span>
            <span className="text-right tabular-nums">
              <span className="font-medium">{formatPrice(r.revenue)}</span>
              <span className="block text-xs text-foreground/50">
                {r.units} sold · {share}%
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function Trend({ now, prev }: { now: number; prev: number }) {
  if (now === prev) return null;
  const up = now > prev;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <span
      className={cn(
        "inline-grid size-4 place-items-center rounded-full [&_svg]:size-2.5",
        up
          ? "bg-foreground/5 text-foreground/70"
          : "bg-primary/10 text-primary",
      )}
    >
      <Icon aria-hidden />
      <span className="sr-only">
        {up ? "up" : "down"} from {prev}
      </span>
    </span>
  );
}
