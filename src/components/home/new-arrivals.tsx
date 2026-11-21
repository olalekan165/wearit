"use client";

import { useState } from "react";

import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import type { Product, ProductCategory } from "@/types/product";

type Filter = "all" | ProductCategory;

export function NewArrivals({
  products,
  labels,
}: {
  products: Product[];
  labels: Record<ProductCategory, string>;
}) {
  const [filter, setFilter] = useState<Filter>("all");

  // Only offer filters that have products behind them.
  const categories = Array.from(new Set(products.map((p) => p.category)));
  const visible =
    filter === "all" ? products : products.filter((p) => p.category === filter);

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    ...categories.map((c) => ({ value: c, label: labels[c] })),
  ];

  return (
    <Section id="new-arrivals" aria-labelledby="new-arrivals-title">
      <SectionHeader
        title={
          <Heading id="new-arrivals-title">
            New <Accent>arrivals</Accent>
          </Heading>
        }
        action={
          <div
            role="group"
            aria-label="Filter by category"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 md:-mx-8 md:px-8 lg:mx-0 lg:px-0"
          >
            {filters.map((f) => (
              <Button
                key={f.value}
                size="sm"
                variant={filter === f.value ? "selected" : "secondary"}
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        }
      />
      <ul className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        Showing {visible.length} products
      </p>
    </Section>
  );
}
