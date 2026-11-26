/**
 * Fulfilment stages for paid orders, shared by the admin UI and the server.
 * The server (advanceFulfilment in src/db/admin.ts) is the authority.
 */
export const FULFILMENT_STATUSES = [
  "new",
  "in_production",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type FulfilmentStatus = (typeof FULFILMENT_STATUSES)[number];

export const FULFILMENT_LABELS: Record<FulfilmentStatus, string> = {
  new: "New",
  in_production: "In production",
  ready: "Ready to ship",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Button text for moving an order to a stage. */
export const FULFILMENT_ACTIONS: Record<FulfilmentStatus, string> = {
  new: "Reopen",
  in_production: "Start production",
  ready: "Mark ready to ship",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
};

const TRANSITIONS: Record<FulfilmentStatus, FulfilmentStatus[]> = {
  new: ["in_production", "ready", "cancelled"],
  in_production: ["ready", "cancelled"],
  ready: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function isFulfilmentStatus(value: unknown): value is FulfilmentStatus {
  return (FULFILMENT_STATUSES as readonly unknown[]).includes(value);
}

/**
 * Next stages an order may move to. Orders with a made-to-measure line must
 * go through production; they can't skip from New to Ready.
 */
export function nextStages(
  from: FulfilmentStatus,
  { hasCustom }: { hasCustom: boolean },
): FulfilmentStatus[] {
  return TRANSITIONS[from].filter(
    (to) => !(hasCustom && from === "new" && to === "ready"),
  );
}
