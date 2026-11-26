"use client";

import { useSyncExternalStore } from "react";

import {
  CUSTOM_SIZE,
  isMeasurements,
  lineKey,
  type Measurements,
} from "@/lib/measurements";

/**
 * Client-side cart kept in localStorage. It stores only what the shopper chose
 * (product slug, size, quantity, and measurements for custom sizes); prices
 * and stock are looked up from the catalogue when the cart is shown, so they
 * are never stale. The server re-prices it all again at checkout.
 */
export type CartItem = {
  slug: string;
  size: string;
  quantity: number;
  /** Only for the "Custom" size: the shopper's measurements in inches. */
  measurements?: Measurements;
};

const STORAGE_KEY = "latpachams-cart-v1";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY;

function isCartItem(value: unknown): value is CartItem {
  const v = value as CartItem;
  return (
    typeof v?.slug === "string" &&
    typeof v.size === "string" &&
    Number.isInteger(v.quantity) &&
    v.quantity > 0 &&
    (v.size === CUSTOM_SIZE
      ? isMeasurements(v.measurements)
      : v.measurements === undefined)
  );
}

/** Same array reference until the stored value changes (useSyncExternalStore needs that). */
function read(): CartItem[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage blocked (e.g. some private modes): behave as an empty cart.
  }
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedItems = Array.isArray(parsed) ? parsed.filter(isCartItem) : EMPTY;
  } catch {
    cachedItems = EMPTY;
  }
  return cachedItems;
}

function write(items: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full or blocked; the in-memory update below still applies.
  }
  cachedRaw = null;
  cachedItems = items;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep other tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    count,
    /** Units of a product across all sizes, for stock limits. */
    quantityOf: (slug: string) =>
      items
        .filter((item) => item.slug === slug)
        .reduce((sum, item) => sum + item.quantity, 0),
    add(slug: string, size: string, quantity = 1, measurements?: Measurements) {
      const item: CartItem =
        size === CUSTOM_SIZE
          ? { slug, size, quantity, measurements }
          : { slug, size, quantity };
      const key = lineKey(item);
      const current = read();
      const existing = current.find((line) => lineKey(line) === key);
      write(
        existing
          ? current.map((line) =>
              line === existing
                ? { ...line, quantity: line.quantity + quantity }
                : line,
            )
          : [...current, item],
      );
    },
    /** `key` comes from `lineKey()` in `@/lib/measurements`. */
    setQuantity(key: string, quantity: number) {
      write(
        quantity > 0
          ? read().map((item) =>
              lineKey(item) === key ? { ...item, quantity } : item,
            )
          : read().filter((item) => lineKey(item) !== key),
      );
    },
    remove(key: string) {
      write(read().filter((item) => lineKey(item) !== key));
    },
    /** Empty the cart, e.g. after a successful payment. */
    clear() {
      write(EMPTY);
    },
  };
}

/** False during prerender and hydration, true once running in the browser. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

function noopSubscribe() {
  return () => {};
}
