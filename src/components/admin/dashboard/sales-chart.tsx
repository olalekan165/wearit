"use client";

import { useId, useState } from "react";

import { cn, formatPrice } from "@/lib/utils";

export type SalesPoint = {
  /** YYYY-MM-DD, a calendar day in Lagos. */
  day: string;
  revenue: number;
  orders: number;
  prevRevenue: number;
  prevOrders: number;
};

const W = 1000;
const H = 300;

/** A round axis maximum just above `value` (1, 2, 2.5 or 5 × 10ⁿ). */
function niceMax(value: number) {
  if (value <= 0) return 100_000; // ₦1,000 keeps an empty chart readable.
  const power = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (value <= step * power) return step * power;
  }
  return 10 * power;
}

const compact = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  notation: "compact",
  maximumFractionDigits: 1,
});

function dayLabel(day: string, long: boolean) {
  return new Intl.DateTimeFormat("en-NG", {
    ...(long
      ? { weekday: "short", day: "numeric", month: "short" }
      : { day: "numeric", month: "short" }),
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

function weekday(day: string) {
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * Daily revenue for the chosen window (red line) against the window before
 * it (dashed grey). One axis, one measure. Hover or arrow keys move a
 * crosshair with a tooltip; a table view is available to screen readers.
 */
export function SalesChart({ series }: { series: SalesPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const tableId = useId();
  const n = series.length;
  const max = niceMax(
    Math.max(...series.map((p) => Math.max(p.revenue, p.prevRevenue))),
  );
  const x = (i: number) => (n === 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / max) * H;
  const line = (key: "revenue" | "prevRevenue") =>
    series.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p[key])}`).join(" ");
  const area = `${line("revenue")} L${x(n - 1)},${H} L${x(0)},${H} Z`;

  const ticks = [0, 1, 2, 3, 4].map((t) => (max * t) / 4);
  // Weekdays fit for a week; longer ranges get at most four dates.
  const step = n <= 7 ? 1 : Math.ceil(n / 4);
  const xTicks = series
    .map((p, i) => ({ i, p }))
    .filter(({ i }) => (n - 1 - i) % step === 0);
  const short = n <= 7;

  const point = active === null ? null : series[active];
  const left = active === null ? 0 : (x(active) / W) * 100;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-2">
        {/* Y axis */}
        <div className="relative h-60" aria-hidden>
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2 text-xs text-foreground/50 tabular-nums"
              style={{ top: `${100 - (t / max) * 100}%` }}
            >
              {compact.format(t / 100)}
            </span>
          ))}
        </div>

        <div className="relative h-60">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            aria-hidden
          >
            {ticks.map((t) => (
              <line
                key={t}
                x1={0}
                x2={W}
                y1={y(t)}
                y2={y(t)}
                className="stroke-foreground/10"
                strokeDasharray={t === 0 ? undefined : "4 6"}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path d={area} className="fill-primary/10" />
            <path
              d={line("prevRevenue")}
              fill="none"
              className="stroke-foreground/30"
              strokeWidth={2}
              strokeDasharray="6 6"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={line("revenue")}
              fill="none"
              className="stroke-primary"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            {point ? (
              <line
                x1={x(active!)}
                x2={x(active!)}
                y1={0}
                y2={H}
                className="stroke-foreground/25"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>

          {point ? (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-background"
                style={{
                  left: `${left}%`,
                  top: `${(y(point.revenue) / H) * 100}%`,
                }}
              />
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-2 z-10 flex w-max flex-col gap-1 rounded-xl border border-foreground/10 bg-background px-3 py-2 text-sm shadow-lg",
                  left > 60
                    ? "-translate-x-[calc(100%+12px)]"
                    : "translate-x-3",
                )}
                style={{ left: `${left}%` }}
              >
                <span className="text-foreground/60">
                  {dayLabel(point.day, true)}
                </span>
                <span className="font-medium tabular-nums">
                  {formatPrice(point.revenue)} · {point.orders}{" "}
                  {point.orders === 1 ? "order" : "orders"}
                </span>
                <span className="text-foreground/60 tabular-nums">
                  Previous period {formatPrice(point.prevRevenue)}
                </span>
              </div>
            </>
          ) : null}

          {/* Hit area: wider than the line, follows the pointer or arrow keys. */}
          <div
            role="img"
            tabIndex={0}
            aria-label="Daily revenue chart. Use the left and right arrow keys to read each day."
            aria-describedby={tableId}
            className="absolute inset-0 cursor-crosshair rounded-lg outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const f = (e.clientX - rect.left) / rect.width;
              setActive(Math.min(n - 1, Math.max(0, Math.round(f * (n - 1)))));
            }}
            onPointerLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              setActive((a) =>
                a === null
                  ? n - 1
                  : Math.min(
                      n - 1,
                      Math.max(0, a + (e.key === "ArrowRight" ? 1 : -1)),
                    ),
              );
            }}
          />
        </div>

        {/* X axis */}
        <div />
        <div className="relative h-5" aria-hidden>
          {xTicks.map(({ i, p }) => (
            <span
              key={p.day}
              className={cn(
                "absolute text-xs whitespace-nowrap text-foreground/50",
                i === 0
                  ? "left-0"
                  : i === n - 1
                    ? "right-0"
                    : "-translate-x-1/2",
                i === active && "font-medium text-foreground",
              )}
              style={
                i === 0 || i === n - 1
                  ? undefined
                  : { left: `${(x(i) / W) * 100}%` }
              }
            >
              {short ? weekday(p.day) : dayLabel(p.day, false)}
            </span>
          ))}
        </div>
      </div>

      <table id={tableId} className="sr-only">
        <caption>Daily revenue</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Revenue</th>
            <th scope="col">Orders</th>
            <th scope="col">Previous period</th>
          </tr>
        </thead>
        <tbody>
          {series.map((p) => (
            <tr key={p.day}>
              <th scope="row">{dayLabel(p.day, true)}</th>
              <td>{formatPrice(p.revenue)}</td>
              <td>{p.orders}</td>
              <td>{formatPrice(p.prevRevenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
