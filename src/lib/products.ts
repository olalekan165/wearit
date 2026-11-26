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
  { value: "under-50k", label: "Under ₦50,000", min: 0, max: 5_000_000 },
  {
    value: "50k-100k",
    label: "₦50,000–₦100,000",
    min: 5_000_000,
    max: 10_000_000,
  },
  {
    value: "100k-150k",
    label: "₦100,000–₦150,000",
    min: 10_000_000,
    max: 15_000_000,
  },
  { value: "150k-plus", label: "₦150,000+", min: 15_000_000, max: Infinity },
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

export function stockStatus(product: Pick<Product, "stock">): StockStatus {
  if (product.stock <= 0) return "sold-out";
  if (product.stock <= LOW_STOCK_THRESHOLD) return "low-stock";
  return "in-stock";
}

/**
 * Whether a category can be made to measure. Everything with a size run can;
 * one-size pieces (accessories) can't.
 */
export function offersCustomSize(categorySlug: string) {
  return sizesFor(categorySlug).length > 1;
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

/** Lowercase and strip accents so "Marín" matches "marin". */
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Matches the term, or its singular for simple plurals ("dresses", "jackets"). */
function includesTerm(haystack: string, term: string) {
  if (haystack.includes(term)) return true;
  if (
    term.length > 3 &&
    term.endsWith("es") &&
    haystack.includes(term.slice(0, -2))
  )
    return true;
  return (
    term.length > 3 &&
    term.endsWith("s") &&
    haystack.includes(term.slice(0, -1))
  );
}

/**
 * Keyword search over name, category and description. Every word must match
 * somewhere; name matches rank above category, then description. Ties keep
 * catalogue order.
 */
export function searchProducts(products: Product[], query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const phrase = terms.join(" ");
  const scored = products.flatMap((product, index) => {
    const name = normalize(product.name);
    const category = normalize(product.category.name);
    const description = normalize(product.description);
    let score = name.includes(phrase) ? 10 : 0;
    for (const term of terms) {
      if (includesTerm(name, term)) score += 3;
      else if (includesTerm(category, term)) score += 2;
      else if (includesTerm(description, term)) score += 1;
      else return [];
    }
    return [{ product, score, index }];
  });

  return scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((s) => s.product);
}
