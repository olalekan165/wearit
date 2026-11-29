import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge the custom theme tokens in globals.css; otherwise
// `text-h1` is mistaken for a text colour and dropped next to `text-primary`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["h1", "h2", "h3", "h4", "h5", "h6", "display"],
      container: ["site"],
    },
  },
});

/** Merge Tailwind class names, resolving conflicts (e.g. `p-2` vs `p-4`). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format an amount in minor units (e.g. cents) as a currency string. */
export function formatPrice(
  amountInMinorUnits: number,
  currency = "NGN",
  locale = "en-NG",
) {
  // Naira prices are shown in whole naira; kobo is stored but not displayed.
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amountInMinorUnits / 100);
}
