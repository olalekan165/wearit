import { Suspense } from "react";
import type { Metadata } from "next";

import { ShopEditorial } from "@/components/listing/shop-editorial";
import {
  defaultListingState,
  ListingView,
  ProductListing,
} from "@/components/listing/product-listing";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { featuredCategories } from "@/content/site";
import { getCategories, getProducts } from "@/db/queries";

export const metadata: Metadata = {
  title: "Products",
  description: "Browse outerwear, tops, bottoms, dresses and accessories.",
};

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);
  const listing = {
    products,
    categories: categories.map(({ slug, name }) => ({ slug, name })),
    // Match tile imagery to database categories; drop any that don't exist.
    featured: featuredCategories.flatMap(({ category, image }) => {
      const match = categories.find((c) => c.slug === category);
      return match
        ? [{ category: { slug: match.slug, name: match.name }, image }]
        : [];
    }),
  };

  return (
    <>
      <div className="bg-surface pt-8 pb-8 lg:pt-12 lg:pb-12">
        <Container>
          <Heading as="h1" size="display" className="text-center">
            The <Accent>collection</Accent>
          </Heading>
        </Container>
      </div>
      {/*
        Filters live in the URL, which is only known in the browser for this
        static page. The fallback is the unfiltered listing, so the initial
        HTML already shows products.
      */}
      <Suspense
        fallback={<ListingView {...listing} state={defaultListingState} />}
      >
        <ProductListing {...listing} />
      </Suspense>
      <ShopEditorial />
    </>
  );
}
