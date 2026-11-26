import type { Metadata } from "next";

import {
  CategoryRow,
  NewCategoryForm,
} from "@/components/admin/category-forms";
import { AdminPageHeader } from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import { listCategoriesWithCounts } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Categories" };
export const instant = false;

export default async function CategoriesPage() {
  await requireAdmin("catalog:edit");
  const categories = await listCategoriesWithCounts();
  const nextPosition =
    categories.reduce((max, c) => Math.max(max, c.position), -1) + 1;

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="Shown as tabs and tiles in the store, lowest position first."
      />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <ul className="border-t border-foreground/10">
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
        <section
          aria-labelledby="new-category-title"
          className="flex flex-col gap-5 self-start bg-surface p-6"
        >
          <Heading id="new-category-title" as="h2" size="h5">
            New category
          </Heading>
          <NewCategoryForm nextPosition={nextPosition} />
        </section>
      </div>
    </>
  );
}
