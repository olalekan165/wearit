import type { Product } from "@/types/product";

export const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export type SortOption = (typeof sortOptions)[number]["value"];

export function isSortOption(value: string | null): value is SortOption {
  return sortOptions.some((o) => o.value === value);
}

export function isOnSale(product: Product) {
  return (
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price
  );
}

/** Returns a sorted copy. "featured" keeps the catalogue order. */
export function sortProducts(products: Product[], sort: SortOption) {
  const list = [...products];
  switch (sort) {
    case "newest":
      return list.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    case "price-asc":
      return list.sort((a, b) => a.price - b.price);
    case "price-desc":
      return list.sort((a, b) => b.price - a.price);
    default:
      return list;
  }
}

export function countByCategory(products: Product[]) {
  /** Keyed by category slug. */
  const counts = new Map<string, number>();
  for (const p of products) {
    counts.set(p.category.slug, (counts.get(p.category.slug) ?? 0) + 1);
  }
  return counts;
}

export const priceBands = [
  { value: "under-50", label: "Under $50", min: 0, max: 5000 },
  { value: "50-100", label: "$50–$100", min: 5000, max: 10000 },
  { value: "100-150", label: "$100–$150", min: 10000, max: 15000 },
  { value: "150-plus", label: "$150+", min: 15000, max: Infinity },
] as const;

export type PriceBand = (typeof priceBands)[number]["value"];

export function isPriceBand(value: string | null): value is PriceBand {
  return priceBands.some((b) => b.value === value);
}

/** Price bands are [min, max) in minor units. */
export function inPriceBand(product: Product, band: PriceBand) {
  const { min, max } = priceBands.find((b) => b.value === band)!;
  return product.price >= min && product.price < max;
}

/** At or below this many units a product shows "Only N left". */
export const LOW_STOCK_THRESHOLD = 5;

export type StockStatus = "in-stock" | "low-stock" | "sold-out";

export function stockStatus(product: Product): StockStatus {
  if (product.stock <= 0) return "sold-out";
  if (product.stock <= LOW_STOCK_THRESHOLD) return "low-stock";
  return "in-stock";
}

/** Whole-number percentage off, or 0 when the product isn't discounted. */
export function discountPercent(product: Product) {
  return isOnSale(product)
    ? Math.round((1 - product.price / product.compareAtPrice!) * 100)
    : 0;
}

/** Placeholder size runs until products carry their own variants. */
export function sizesFor(categorySlug: string): string[] {
  switch (categorySlug) {
    case "accessories":
      return ["One size"];
    case "bottoms":
      return ["26", "28", "30", "32", "34"];
    default:
      return ["XS", "S", "M", "L", "XL"];
  }
}

/** Same category first, then the newest of the rest; never the product itself. */
export function relatedProducts(
  product: Product,
  products: Product[],
  count = 4,
) {
  const others = sortProducts(
    products.filter((p) => p.id !== product.id),
    "newest",
  );
  return [
    ...others.filter((p) => p.category.slug === product.category.slug),
    ...others.filter((p) => p.category.slug !== product.category.slug),
  ].slice(0, count);
}
