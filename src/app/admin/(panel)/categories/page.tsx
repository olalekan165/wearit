import type { Metadata } from "next";

import { CATEGORY_COLUMNS } from "@/components/admin/category-columns";
import {
  CategoryRow,
  NewCategoryForm,
} from "@/components/admin/category-forms";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import { featuredCategories } from "@/content/site";
import { listCategoriesWithCounts, listOrderedProducts } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Categories" };
export const instant = false;

export default async function CategoriesPage() {
  await requireAdmin("catalog:edit");
  const [categories, ordered] = await Promise.all([
    listCategoriesWithCounts(),
    listOrderedProducts(),
  ]);
  const nextPosition =
    categories.reduce((max, c) => Math.max(max, c.position), -1) + 1;
  const productTotal = categories.reduce((n, c) => n + c.productCount, 0);

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description={`${categories.length} ${categories.length === 1 ? "category" : "categories"} · ${productTotal} products. Shown as tabs and tiles in the store, lowest position first.`}
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel className="min-w-0 px-2 pb-2 sm:px-4">
          <div
            aria-hidden
            className={cn(
              "hidden border-b border-foreground/10 px-3 pt-5 pb-4 text-sm font-medium text-foreground/60",
              CATEGORY_COLUMNS,
            )}
          >
            <span>Category</span>
            <span>Products</span>
            <span>Sizes</span>
            <span className="sr-only">Actions</span>
          </div>
          {categories.length === 0 ? (
            <p className="px-3 py-12 text-center text-foreground/60">
              No categories yet. Add the first one.
            </p>
          ) : (
            <ul aria-label="Categories">
              {categories.map((category) => (
                <CategoryRow
                  key={category.id}
                  category={{
                    ...category,
                    image: featuredCategories.find(
                      (f) => f.category === category.slug,
                    )?.image,
                    orderedProducts: ordered
                      .filter((p) => p.categoryId === category.id)
                      .map((p) => p.name),
                  }}
                />
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="flex flex-col gap-5 self-start p-5 sm:p-6 xl:sticky xl:top-10">
          <section
            aria-labelledby="new-category-title"
            className="flex flex-col gap-5"
          >
            <Heading id="new-category-title" as="h2" size="h6">
              New category
            </Heading>
            <NewCategoryForm nextPosition={nextPosition} />
          </section>
        </Panel>
      </div>
    </>
  );
}
