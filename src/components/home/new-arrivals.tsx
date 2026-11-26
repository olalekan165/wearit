"use client";

import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

import { CategoryTabs } from "@/components/product/category-tabs";
import { Pagination } from "@/components/product/pagination";
import { ProductCard } from "@/components/product/product-card";
import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import type { Category, Product } from "@/types/product";

/** Two rows of four on desktop. */
const PAGE_SIZE = 8;

/** "all" or a category slug. */
type Filter = string;

/** Newest products, paged locally. The full, filterable list is /products. */
export function NewArrivals({
  products,
  categories,
  title = (
    <>
      New <Accent>arrivals</Accent>
    </>
  ),
  seeAll,
}: {
  products: Product[];
  /**
   * Fixed link under the heading. Omit it to link to /products, keeping the
   * selected category.
   */
  seeAll?: { label: string; href: string };
  /** Section heading; pages with their own h1 pass a different one. */
  title?: React.ReactNode;
  /** In display order; only those with products here become tabs. */
  categories: Category[];
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const gridRef = useRef<HTMLUListElement>(null);

  // Only offer filters that have products behind them.
  const present = new Set(products.map((p) => p.category.slug));
  const matching =
    filter === "all"
      ? products
      : products.filter((p) => p.category.slug === filter);
  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const visible = matching.slice(start, start + PAGE_SIZE);

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    ...categories
      .filter((c) => present.has(c.slug))
      .map((c) => ({ value: c.slug, label: c.name })),
  ];

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
  }

  function changePage(next: number) {
    setPage(next);
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const seeAllLink = seeAll ?? {
    label: "See all products",
    href: filter === "all" ? "/products" : `/products?category=${filter}`,
  };

  return (
    <Section id="new-arrivals" aria-labelledby="new-arrivals-title">
      <SectionHeader
        title={
          <div className="flex flex-col gap-2">
            <Heading id="new-arrivals-title">{title}</Heading>
            <TextLink
              href={seeAllLink.href}
              className="inline-flex items-center gap-1.5 self-start text-sm font-medium"
            >
              {seeAllLink.label}
              <ArrowRight aria-hidden className="size-4" />
            </TextLink>
          </div>
        }
        action={
          <CategoryTabs
            options={filters}
            value={filter}
            onChange={changeFilter}
          />
        }
      />
      <ul
        ref={gridRef}
        className="grid scroll-mt-40 grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6 lg:gap-y-12"
      >
        {visible.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">
        Showing {start + 1} to {start + visible.length} of {matching.length}{" "}
        products
      </p>
      {pageCount > 1 ? (
        <Pagination
          label="New arrivals pages"
          page={page}
          pageCount={pageCount}
          onPageChange={changePage}
          summary={`${start + 1}–${start + visible.length} of ${matching.length}`}
          className="mt-12 lg:mt-16"
        />
      ) : null}
    </Section>
  );
}
