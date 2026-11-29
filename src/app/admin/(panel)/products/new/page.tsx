import type { Metadata } from "next";

import { ProductForm } from "@/components/admin/product-form";
import { AdminPageHeader } from "@/components/admin/ui";
import { listCategoriesWithCounts } from "@/db/admin";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New product" };
export const instant = false;

export default async function NewProductPage() {
  await requireAdmin("catalog:edit");
  const categories = await listCategoriesWithCounts();
  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title="Add a new product"
        description="It goes on sale in the store as soon as you create it."
      />
      <ProductForm
        mode="create"
        categories={categories}
        initial={{
          name: "",
          slug: "",
          description: "",
          categoryId: "",
          price: "",
          compareAtPrice: "",
          stock: "",
          imageUrl: "",
          imageAlt: "",
        }}
      />
    </>
  );
}
