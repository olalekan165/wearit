/**
 * Storefront view of catalogue data, mapped from the database rows in
 * `src/db/queries.ts`. Kept plain and serialisable so it can be passed to
 * client components.
 */
export type Category = {
  slug: string;
  name: string;
};

export type CategoryWithCount = Category & {
  productCount: number;
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: Category;
  /** Price in minor units (kobo for NGN) to avoid floating-point errors. */
  price: number;
  /** Original price in minor units when the item is discounted. */
  compareAtPrice?: number;
  currency: string;
  /** Units available; 0 means sold out. */
  stock: number;
  /** ISO timestamp the product went on sale; drives "Newest" sorting. */
  addedAt: string;
  image: ProductImage;
};

export type ProductImage = {
  src: string;
  alt: string;
};
