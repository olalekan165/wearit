import type { Metadata } from "next";

import { NewArrivals } from "@/components/home/new-arrivals";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { getCategories, getNewArrivals } from "@/db/queries";

export const metadata: Metadata = {
  title: "New arrivals",
  description: "The latest pieces to land in the store, newest first.",
};

export default async function NewArrivalsPage() {
  const [products, categories] = await Promise.all([
    getNewArrivals(),
    getCategories(),
  ]);

  return (
    <>
      <div className="bg-surface pt-8 pb-8 lg:pt-12 lg:pb-12">
        <Container className="flex flex-col items-center gap-4 text-center">
          <Heading as="h1" size="display">
            New <Accent>arrivals</Accent>
          </Heading>
          <p className="max-w-md text-foreground/60">
            The latest {products.length} pieces to land in the store, newest
            first.
          </p>
        </Container>
      </div>
      <NewArrivals
        products={products}
        categories={categories}
        title={
          <>
            Newest <Accent>first</Accent>
          </>
        }
      />
    </>
  );
}
