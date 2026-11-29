"use client";

import { useEffect } from "react";

import { useCart } from "@/lib/cart";

/**
 * Empties the browser cart the first time a paid order is shown. Revisiting
 * an old confirmation link later won't wipe a newer cart.
 */
export function ClearCart({ reference }: { reference: string }) {
  const { clear } = useCart();
  useEffect(() => {
    const key = `latpachams-cleared-${reference}`;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, "1");
    } catch {
      // Storage blocked: clearing anyway is the safer default.
    }
    clear();
  }, [clear, reference]);
  return null;
}
