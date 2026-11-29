import type { Metadata } from "next";

import { ProductSearch } from "@/components/search/product-search";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { getCategories, getNewArrivals, getProducts } from "@/db/queries";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the collection by name, category or detail.",
};

export default async function SearchPage() {
  const [products, categories, newest] = await Promise.all([
    getProducts(),
    getCategories(),
    getNewArrivals(4),
  ]);
  const props = {
    products,
    categories: categories.map(({ slug, name }) => ({ slug, name })),
    newest,
  };

  return (
    <>
      <div className="bg-surface pt-8 pb-6 lg:pt-12 lg:pb-8">
        <Container>
          <Heading as="h1" size="display" className="text-center">
            Find your <Accent>piece</Accent>
          </Heading>
        </Container>
      </div>
      <ProductSearch {...props} />
    </>
  );
}
