import type { Metadata } from "next";

import { CartView } from "@/components/cart/cart-view";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { FREE_DELIVERY_THRESHOLD } from "@/content/site";
import { getNewArrivals, getProducts } from "@/db/queries";

export const metadata: Metadata = {
  title: "Cart",
  robots: { index: false },
};

/**
 * Static shell with the catalogue; the cart itself is read from this
 * browser's storage and priced against live product data.
 */
export default async function CartPage() {
  const [products, suggestions] = await Promise.all([
    getProducts(),
    getNewArrivals(4),
  ]);

  return (
    <>
      <div className="bg-surface pt-8 pb-8 lg:pt-12 lg:pb-12">
        <Container>
          <Heading as="h1" size="display" className="text-center">
            Your <Accent>cart</Accent>
          </Heading>
        </Container>
      </div>
      <CartView
        products={products}
        suggestions={suggestions}
        freeDeliveryThreshold={FREE_DELIVERY_THRESHOLD}
      />
    </>
  );
}
