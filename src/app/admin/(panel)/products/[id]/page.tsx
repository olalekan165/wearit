import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { ProductForm } from "@/components/admin/product-form";
import { AdminPageHeader } from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import {
  getProductById,
  listCategoriesWithCounts,
  productHasOrders,
} from "@/db/admin";
import { koboToNairaText } from "@/lib/admin/validation";
import { requireAdmin } from "@/lib/auth/session";

import { deleteProduct } from "../actions";

export const metadata: Metadata = { title: "Edit product" };
export const instant = false;

export default async function EditProductPage({
  params,
  searchParams,
}: PageProps<"/admin/products/[id]">) {
  await requireAdmin("catalog:edit");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [product, categories, hasOrders, sp] = await Promise.all([
    getProductById(id),
    listCategoriesWithCounts(),
    productHasOrders(id),
    searchParams,
  ]);
  if (!product) notFound();

  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={product.name}
        description={product.category.name}
      />
      {sp.created ? (
        <p role="status" className="mb-6 text-sm font-medium">
          Product created and on sale.
        </p>
      ) : null}
      <ProductForm
        mode="edit"
        id={product.id}
        categories={categories}
        initial={{
          name: product.name,
          slug: product.slug,
          description: product.description,
          categoryId: String(product.categoryId),
          price: koboToNairaText(product.priceCents),
          compareAtPrice:
            product.compareAtPriceCents === null
              ? ""
              : koboToNairaText(product.compareAtPriceCents),
          stock: String(product.stockQuantity),
          imageUrl: product.imageUrl,
          imageAlt: product.imageAlt,
        }}
      />
      <section
        aria-labelledby="danger-title"
        className="mt-4 flex flex-col gap-3 rounded-2xl bg-background p-5 sm:p-6"
      >
        <Heading id="danger-title" as="h2" size="h6">
          Delete product
        </Heading>
        {sp.delete === "blocked" ? (
          <p role="alert" className="text-sm font-medium">
            This product has orders, so it can&rsquo;t be deleted.
          </p>
        ) : null}
        <ConfirmDelete
          action={deleteProduct}
          id={product.id}
          label="Delete product"
          question={`Delete “${product.name}”? It disappears from the store and can’t be undone.`}
          disabled={hasOrders}
          disabledReason="This product appears in orders, so it can’t be deleted. Set its stock to 0 to stop selling it."
        />
      </section>
    </>
  );
}
