import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";

import {
  AdminPageHeader,
  DataTable,
  EmptyRow,
  FilterGroup,
  FilterMenu,
  formatDate,
  SearchBox,
  SegmentedTabs,
  StockBadge,
  Td,
  Th,
  Toolbar,
} from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { listCategoriesWithCounts, listProducts } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";
import { stockStatus, type StockStatus } from "@/lib/products";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };
export const instant = false;

const STOCK_TABS: { value: StockStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in-stock", label: "In stock" },
  { value: "low-stock", label: "Low stock" },
  { value: "sold-out", label: "Sold out" },
];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

type Query = { q: string; category: string; stock: StockStatus | "all" };

function toHref(query: Query) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.stock !== "all") params.set("stock", query.stock);
  const s = params.toString();
  return s ? `/admin/products?${s}` : "/admin/products";
}

export default async function ProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  await requireAdmin("catalog:edit");
  const sp = await searchParams;
  const stockParam = one(sp.stock);
  const query: Query = {
    q: (one(sp.q) ?? "").trim().slice(0, 100),
    category: one(sp.category) ?? "",
    stock: STOCK_TABS.find((t) => t.value === stockParam)?.value ?? "all",
  };
  const [matching, categories] = await Promise.all([
    listProducts({ q: query.q, category: query.category }),
    listCategoriesWithCounts(),
  ]);
  // Stock tabs filter here: the catalogue is small and the counts need every row.
  const counts = {
    all: matching.length,
    "in-stock": 0,
    "low-stock": 0,
    "sold-out": 0,
  };
  for (const p of matching) counts[stockStatus(p)]++;
  const rows =
    query.stock === "all"
      ? matching
      : matching.filter((p) => stockStatus(p) === query.stock);
  const filtered = Boolean(query.q || query.category);

  return (
    <>
      <AdminPageHeader
        title="Products"
        description={`${rows.length} ${rows.length === 1 ? "product" : "products"}${filtered || query.stock !== "all" ? " match" : ""}`}
      />
      {one(sp.deleted) ? (
        <p role="status" className="mb-6 text-sm font-medium">
          Product deleted.
        </p>
      ) : null}

      <SegmentedTabs
        label="Stock"
        tabs={STOCK_TABS.map((tab) => ({
          label: tab.label,
          count: counts[tab.value],
          href: toHref({ ...query, stock: tab.value }),
          active: query.stock === tab.value,
        }))}
      />

      <Toolbar
        actions={
          <Link
            href="/admin/products/new"
            className={buttonVariants({ size: "sm", className: "h-10" })}
          >
            <Plus aria-hidden />
            New product
          </Link>
        }
      >
        <SearchBox
          label="Search products"
          placeholder="Product name"
          defaultValue={query.q}
          hidden={{
            category: query.category || undefined,
            stock: query.stock === "all" ? undefined : query.stock,
          }}
        />
        <FilterMenu active={query.category ? 1 : 0}>
          <FilterGroup
            label="Category"
            options={[
              {
                label: "All",
                href: toHref({ ...query, category: "" }),
                active: !query.category,
              },
              ...categories.map((c) => ({
                label: c.name,
                href: toHref({ ...query, category: c.slug }),
                active: query.category === c.slug,
              })),
            ]}
          />
        </FilterMenu>
        {filtered ? (
          <Link
            href={toHref({ q: "", category: "", stock: query.stock })}
            className="text-sm font-medium text-primary hover:underline"
          >
            Clear search and filters
          </Link>
        ) : null}
      </Toolbar>

      <DataTable caption="Products">
        <thead>
          <tr>
            <Th>Product</Th>
            <Th>Category</Th>
            <Th>Stock</Th>
            <Th>Added</Th>
            <Th className="text-right">Price</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={5}>
              {query.q
                ? `No products match “${query.q}”.`
                : "No products match."}
            </EmptyRow>
          ) : (
            rows.map((p) => (
              <tr
                key={p.id}
                className="transition-colors hover:bg-foreground/[0.02]"
              >
                <Td className="max-w-80">
                  <span className="flex items-center gap-3">
                    <span className="relative block aspect-[4/5] w-10 shrink-0 overflow-hidden bg-surface">
                      <Image
                        src={p.imageUrl}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </span>
                    <span className="min-w-0">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="block truncate font-medium underline-offset-4 hover:underline"
                      >
                        {p.name}
                      </Link>
                      <span className="block truncate text-foreground/60">
                        /{p.slug}
                      </span>
                    </span>
                  </span>
                </Td>
                <Td className="text-foreground/70">{p.categoryName}</Td>
                <Td>
                  <StockBadge stock={p.stock} />
                </Td>
                <Td className="whitespace-nowrap">
                  {formatDate(p.publishedAt)}
                </Td>
                <Td className="text-right whitespace-nowrap tabular-nums">
                  <span className="font-medium">
                    {formatPrice(p.priceCents, p.currency)}
                  </span>
                  {p.compareAtPriceCents ? (
                    <s className="block text-foreground/50">
                      {formatPrice(p.compareAtPriceCents, p.currency)}
                    </s>
                  ) : null}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </DataTable>
    </>
  );
}
