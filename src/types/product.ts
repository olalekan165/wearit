/**
 * Placeholder product shape for UI work. Not a database schema; revisit when
 * the data layer is designed.
 */
export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: ProductCategory;
  /** Price in minor units (e.g. cents) to avoid floating-point errors. */
  price: number;
  /** Original price in minor units when the item is discounted. */
  compareAtPrice?: number;
  currency: string;
  images: ProductImage[];
};

export type ProductImage = {
  src: string;
  alt: string;
};

export type ProductCategory =
  "outerwear" | "tops" | "bottoms" | "dresses" | "accessories";
