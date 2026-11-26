import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus, Search } from "lucide-react";

import {
  AdminPageHeader,
  DataTable,
  EmptyRow,
  formatDate,
  StockBadge,
  Td,
  Th,
} from "@/components/admin/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import { inputClass } from "@/components/ui/input-styles";
import { listCategoriesWithCounts, listProducts } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";
import { cn, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  await requireAdmin("catalog:edit");
  const sp = await searchParams;
  const q = (one(sp.q) ?? "").trim().slice(0, 100);
  const category = one(sp.category) ?? "";
  const [rows, categories] = await Promise.all([
    listProducts({ q, category }),
    listCategoriesWithCounts(),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Products"
        description={`${rows.length} ${rows.length === 1 ? "product" : "products"}${q || category ? " match" : ""}`}
        actions={
          <Link
            href="/admin/products/new"
            className={buttonVariants({ size: "sm" })}
          >
            <Plus aria-hidden />
            New product
          </Link>
        }
      />
      {one(sp.deleted) ? (
        <p role="status" className="mb-6 text-sm font-medium">
          Product deleted.
        </p>
      ) : null}

      <form
        role="search"
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <label className="flex flex-1 flex-col gap-2">
          <span className="text-sm font-medium">Search</span>
          <span className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-foreground/40"
            />
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Product name"
              className={inputClass(false, "h-11 pl-11")}
            />
          </span>
        </label>
        <label className="flex flex-col gap-2 sm:w-56">
          <span className="text-sm font-medium">Category</span>
          <select
            name="category"
            defaultValue={category}
            className={inputClass(false, "h-11 cursor-pointer")}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="sm" variant="secondary" className="h-11">
          Apply
        </Button>
      </form>

      <DataTable caption="Products">
        <thead>
          <tr>
            <Th className="w-16">
              <span className="sr-only">Photo</span>
            </Th>
            <Th>Name</Th>
            <Th>Category</Th>
            <Th className="text-right">Price</Th>
            <Th>Stock</Th>
            <Th>Added</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={6}>No products match.</EmptyRow>
          ) : (
            rows.map((p) => (
              <tr key={p.id} className="hover:bg-foreground/[0.02]">
                <Td className="py-2">
                  <span className="relative block aspect-[4/5] w-10 overflow-hidden bg-surface">
                    <Image
                      src={p.imageUrl}
                      alt=""
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </span>
                </Td>
                <Td>
                  <Link
                    href={`/admin/products/${p.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {p.name}
                  </Link>
                </Td>
                <Td className="text-foreground/70">{p.categoryName}</Td>
                <Td className="text-right whitespace-nowrap tabular-nums">
                  {formatPrice(p.priceCents, p.currency)}
                  {p.compareAtPriceCents ? (
                    <s className={cn("block text-foreground/50")}>
                      {formatPrice(p.compareAtPriceCents, p.currency)}
                    </s>
                  ) : null}
                </Td>
                <Td>
                  <StockBadge stock={p.stock} />
                </Td>
                <Td className="whitespace-nowrap text-foreground/70">
                  {formatDate(p.publishedAt)}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </DataTable>
    </>
  );
}
