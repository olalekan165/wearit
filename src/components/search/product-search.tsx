"use client";

import {
  useDeferredValue,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";

import { ProductCard } from "@/components/product/product-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { searchProducts } from "@/lib/products";
import { cn } from "@/lib/utils";
import type { Category, Product } from "@/types/product";

type SearchProps = {
  products: Product[];
  categories: Category[];
  /** Shown before anything is typed. */
  newest: Product[];
};

/** `?q=` from the address bar; empty during prerender and hydration. */
function useUrlQuery() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("popstate", onChange);
      return () => window.removeEventListener("popstate", onChange);
    },
    () => new URLSearchParams(window.location.search).get("q") ?? "",
    () => "",
  );
}

/**
 * Starts from `?q=` and keeps the URL in step as you type, so a search can be
 * shared or reloaded. The input is part of the static page (no Suspense
 * fallback to be swapped out), so nothing typed during loading is lost.
 */
export function ProductSearch(props: SearchProps) {
  const urlQuery = useUrlQuery();
  // null until the visitor types; until then the URL decides.
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? urlQuery;

  function change(next: string) {
    setTyped(next);
    const url = new URL(window.location.href);
    if (next.trim()) url.searchParams.set("q", next);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }

  return <SearchView {...props} query={query} onQueryChange={change} />;
}

/** The search UI for a given query. */
export function SearchView({
  products,
  categories,
  newest,
  query,
  onQueryChange,
}: SearchProps & {
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  // Keep typing responsive; results catch up a frame later if needed.
  const deferred = useDeferredValue(query);
  const trimmed = deferred.trim();
  const results = trimmed ? searchProducts(products, trimmed) : [];

  function clear() {
    onQueryChange("");
    inputRef.current?.focus();
  }

  return (
    <>
      <div className="bg-surface pb-10 lg:pb-14">
        <Container className="flex flex-col items-center gap-6">
          <form
            role="search"
            action="/search"
            onSubmit={(e) => {
              // Results are already live; Enter just closes the mobile keyboard.
              e.preventDefault();
              inputRef.current?.blur();
            }}
            className="relative w-full max-w-2xl"
          >
            <label htmlFor={inputId} className="sr-only">
              Search products
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-foreground/60"
            />
            <input
              ref={inputRef}
              id={inputId}
              name="q"
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search jackets, dresses, denim…"
              autoComplete="off"
              enterKeyHint="search"
              autoFocus
              className={cn(
                "h-14 w-full rounded-full border border-foreground/10 bg-background pr-14 pl-13 text-base",
                "placeholder:text-foreground/60 [&::-webkit-search-cancel-button]:hidden",
              )}
            />
            {query ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Clear search"
                onClick={clear}
                className="absolute top-1/2 right-3 -translate-y-1/2"
              >
                <X aria-hidden />
              </Button>
            ) : null}
          </form>

          {trimmed ? null : (
            <div className="flex w-full max-w-2xl flex-col items-center gap-3">
              <p className="text-sm text-foreground/60">Try a category</p>
              <div className="flex flex-wrap justify-center gap-2">
                {categories.map((c) => (
                  <Button
                    key={c.slug}
                    variant="secondary"
                    size="sm"
                    onClick={() => onQueryChange(c.name)}
                  >
                    {c.name}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </Container>
      </div>

      <p className="sr-only" aria-live="polite">
        {trimmed
          ? `${results.length} ${results.length === 1 ? "result" : "results"} for ${trimmed}`
          : ""}
      </p>

      {!trimmed ? (
        <Section aria-labelledby="search-newest-title">
          <SectionHeader
            title={
              <Heading id="search-newest-title">
                Just <Accent>in</Accent>
              </Heading>
            }
            action={
              <TextLink href="/new-arrivals" className="text-sm font-medium">
                See all new arrivals
              </TextLink>
            }
          />
          <ProductGrid products={newest} />
        </Section>
      ) : results.length > 0 ? (
        <Section aria-labelledby="search-results-title">
          <SectionHeader
            title={
              <Heading id="search-results-title" size="h3">
                {results.length} {results.length === 1 ? "result" : "results"}{" "}
                for <Accent>“{trimmed}”</Accent>
              </Heading>
            }
          />
          <ProductGrid products={results} />
        </Section>
      ) : (
        <Section aria-labelledby="search-empty-title">
          <div className="flex flex-col items-start gap-4 border-y py-12 lg:py-16">
            <Heading id="search-empty-title" size="h3">
              No results for <Accent>“{trimmed}”</Accent>
            </Heading>
            <p className="max-w-md text-foreground/60">
              Check the spelling, try a broader word, or browse a category
              instead.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="dark" onClick={clear}>
                Clear search
              </Button>
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/products?category=${c.slug}`}
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </Section>
      )}
    </>
  );
}

function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-12">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          />
        </li>
      ))}
    </ul>
  );
}
