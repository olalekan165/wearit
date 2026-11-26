import type { Metadata } from "next";

import { CheckoutForm } from "@/components/checkout/checkout-form";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { getProducts } from "@/db/queries";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const products = await getProducts();

  return (
    <>
      <div className="bg-surface pt-8 pb-8 lg:pt-12 lg:pb-12">
        <Container>
          <Heading as="h1" size="display" className="text-center">
            <Accent>Checkout</Accent>
          </Heading>
        </Container>
      </div>
      <CheckoutForm products={products} />
    </>
  );
}
