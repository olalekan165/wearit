"use client";

import { useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

import { CategoryCard } from "@/components/product/category-card";
import { CategoryTabs } from "@/components/product/category-tabs";
import { Pagination } from "@/components/product/pagination";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { SectionHeader } from "@/components/ui/section";
import {
  countByCategory,
  inPriceBand,
  isOnSale,
  isPriceBand,
  isSortOption,
  priceBands,
  sortOptions,
  sortProducts,
  type PriceBand,
  type SortOption,
} from "@/lib/products";
import { cn } from "@/lib/utils";
import type { Category, Product, ProductImage } from "@/types/product";

const PAGE_SIZE = 12;

/** "all" or a category slug. */
type CategoryFilter = string;

export type ListingState = {
  category: CategoryFilter;
  sort: SortOption;
  sale: boolean;
  price: PriceBand | null;
  page: number;
};

export const defaultListingState: ListingState = {
  category: "all",
  sort: "featured",
  sale: false,
  price: null,
  page: 1,
};

type ListingProps = {
  products: Product[];
  /** All categories in display order; drives the tabs. */
  categories: Category[];
  /** Image tiles above the grid, already matched to their category. */
  featured: { category: Category; image: ProductImage }[];
};

/** Reads filters from the URL so views can be shared and survive reloads. */
export function ProductListing(props: ListingProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const slugs = props.categories.map((c) => c.slug);

  const category = searchParams.get("category");
  const sort = searchParams.get("sort");
  const price = searchParams.get("price");
  const page = Number(searchParams.get("page"));
  const state: ListingState = {
    category: category && slugs.includes(category) ? category : "all",
    sort: isSortOption(sort) ? sort : "featured",
    sale: searchParams.get("sale") === "1",
    price: isPriceBand(price) ? price : null,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };

  function update(next: Partial<ListingState>) {
    // Any filter change returns to the first page.
    const merged = { ...state, page: 1, ...next };
    const query = new URLSearchParams();
    if (merged.category !== "all") query.set("category", merged.category);
    if (merged.sale) query.set("sale", "1");
    if (merged.price) query.set("price", merged.price);
    if (merged.sort !== "featured") query.set("sort", merged.sort);
    if (merged.page > 1) query.set("page", String(merged.page));
    const qs = query.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return <ListingView {...props} state={state} onChange={update} />;
}

/**
 * The listing UI for a given state. Rendered with the default state as the
 * static Suspense fallback, then with the URL state once hydrated.
 */
export function ListingView({
  products,
  categories,
  featured,
  state,
  onChange,
}: ListingProps & {
  state: ListingState;
  onChange?: (next: Partial<ListingState>) => void;
}) {
  const panelId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Secondary filters (sale, price) narrow everything, including tab counts.
  const narrowed = products.filter(
    (p) =>
      (!state.sale || isOnSale(p)) &&
      (!state.price || inPriceBand(p, state.price)),
  );
  const counts = countByCategory(narrowed);
  const allCounts = countByCategory(products);
  const matching = sortProducts(
    state.category === "all"
      ? narrowed
      : narrowed.filter((p) => p.category.slug === state.category),
    state.sort,
  );

  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const page = Math.min(state.page, pageCount);
  const start = (page - 1) * PAGE_SIZE;
  const visible = matching.slice(start, start + PAGE_SIZE);
  const activeFilters = Number(state.sale) + Number(state.price !== null);

  const tabs = [
    { value: "all" as CategoryFilter, label: "All", count: narrowed.length },
    ...categories.map((c) => ({
      value: c.slug,
      label: c.name,
      count: counts.get(c.slug) ?? 0,
    })),
  ];

  function goToPage(next: number) {
    onChange?.({ page: next });
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      {/* Category tiles: the image-led way in, mirroring the tabs below. */}
      <div className="bg-surface pb-10 lg:pb-20">
        <Container>
          <ul className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:gap-4">
            {featured.map(({ category, image }) => (
              <li key={category.slug}>
                <CategoryCard
                  href={
                    state.category === category.slug
                      ? "/products#products"
                      : `/products?category=${category.slug}#products`
                  }
                  title={category.name}
                  count={allCounts.get(category.slug) ?? 0}
                  image={image}
                  selected={state.category === category.slug}
                  className="aspect-square md:aspect-[4/5]"
                />
              </li>
            ))}
          </ul>
        </Container>
      </div>

      <section
        id="products"
        aria-labelledby="products-title"
        className="py-10 lg:py-20"
      >
        <Container>
          <div className="mb-6 flex items-center justify-between gap-4">
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={filtersOpen}
              aria-controls={panelId}
              onClick={() => setFiltersOpen((open) => !open)}
              className="-ml-4"
            >
              <SlidersHorizontal aria-hidden />
              {filtersOpen ? "Hide filters" : "Show filters"}
              {activeFilters > 0 ? (
                <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
                  {activeFilters}
                </span>
              ) : null}
            </Button>
            <SortSelect
              value={state.sort}
              onChange={(sort) => onChange?.({ sort })}
            />
          </div>

          <div
            id={panelId}
            hidden={!filtersOpen}
            className="mb-10 border-y py-6"
          >
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-12">
              <FilterGroup label="Price">
                {priceBands.map((band) => (
                  <Button
                    key={band.value}
                    size="sm"
                    variant={
                      state.price === band.value ? "selected" : "secondary"
                    }
                    aria-pressed={state.price === band.value}
                    onClick={() =>
                      onChange?.({
                        price: state.price === band.value ? null : band.value,
                      })
                    }
                  >
                    {band.label}
                  </Button>
                ))}
              </FilterGroup>
              <FilterGroup label="Offers">
                <Button
                  size="sm"
                  variant={state.sale ? "selected" : "secondary"}
                  aria-pressed={state.sale}
                  onClick={() => onChange?.({ sale: !state.sale })}
                >
                  On sale
                </Button>
              </FilterGroup>
              {activeFilters > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="self-start underline underline-offset-4 md:mt-8 md:ml-auto"
                  onClick={() => onChange?.({ sale: false, price: null })}
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          </div>

          <SectionHeader
            title={
              <Heading id="products-title">
                {state.category === "all" ? (
                  <>
                    All <Accent>products</Accent>
                  </>
                ) : (
                  <>
                    Shop{" "}
                    <Accent>
                      {categories
                        .find((c) => c.slug === state.category)
                        ?.name.toLowerCase()}
                    </Accent>
                  </>
                )}
              </Heading>
            }
            action={
              <CategoryTabs
                options={tabs}
                value={state.category}
                onChange={(category) => onChange?.({ category })}
              />
            }
          />

          <div ref={gridRef} className="scroll-mt-40">
            {visible.length > 0 ? (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-12">
                {visible.map((product, i) => (
                  <li key={product.id}>
                    <ProductCard
                      product={product}
                      sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                      preload={page === 1 && i < 4}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-start gap-4 border-y py-16">
                <p className="text-h5 font-medium">
                  Nothing matches these filters.
                </p>
                <p className="text-foreground/60">
                  Try another price range or category.
                </p>
                <Button
                  variant="secondary"
                  onClick={() =>
                    onChange?.({ category: "all", sale: false, price: null })
                  }
                >
                  Clear all filters
                </Button>
              </div>
            )}
          </div>

          <p className="sr-only" aria-live="polite">
            {matching.length} products found
          </p>

          {matching.length > 0 ? (
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={goToPage}
              summary={`${start + 1}–${start + visible.length} of ${matching.length}`}
              className="mt-12 lg:mt-16"
            />
          ) : null}
        </Container>
      </section>
    </>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-3">
      <p id={id} className="text-sm font-medium">
        {label}
      </p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {children}
      </div>
    </div>
  );
}

function SortSelect({
  value,
  onChange,
}: {
  value: SortOption;
  onChange: (value: SortOption) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor={id}
        className="sr-only text-sm text-foreground/60 sm:not-sr-only"
      >
        Sort by
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            if (isSortOption(next)) onChange(next);
          }}
          className={cn(
            "h-9 cursor-pointer appearance-none rounded-full border border-foreground/10 bg-background pr-9 pl-4 text-sm font-medium",
            "transition-colors hover:bg-foreground/5",
          )}
        >
          {sortOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        />
      </div>
    </div>
  );
}
