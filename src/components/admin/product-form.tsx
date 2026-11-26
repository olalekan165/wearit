"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ExternalLink, Ruler } from "lucide-react";

import {
  createProduct,
  updateProduct,
  type ProductFormState,
} from "@/app/admin/(panel)/products/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Field, SelectField, TextareaField } from "@/components/ui/field";
import {
  slugify,
  validateProduct,
  type ProductFieldErrors,
  type ProductInput,
} from "@/lib/admin/validation";
import { offersCustomSize, sizesFor } from "@/lib/products";
import { cn } from "@/lib/utils";

import { ImageUpload } from "./image-upload";
import { Panel } from "./ui";

function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <Heading as="h2" size="h6">
      {children}
    </Heading>
  );
}

/**
 * Create or edit a product. Fields are controlled so values survive the
 * server round trip (React resets uncontrolled forms after an action).
 */
export function ProductForm({
  mode,
  id,
  initial,
  categories,
}: {
  mode: "create" | "edit";
  id?: number;
  initial: ProductInput;
  categories: { id: number; slug: string; name: string }[];
}) {
  const [values, setValues] = useState(initial);
  const [clientErrors, setClientErrors] = useState<ProductFieldErrors>({});
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [state, action, pending] = useActionState<ProductFormState, FormData>(
    mode === "create" ? createProduct : updateProduct,
    {},
  );
  const errors = { ...state.fieldErrors, ...clientErrors };

  function set<K extends keyof ProductInput>(key: K, value: string) {
    setValues((v) => {
      const next = { ...v, [key]: value };
      if (key === "name" && !slugTouched) next.slug = slugify(value);
      return next;
    });
    setClientErrors((e) => ({ ...e, [key]: undefined }));
  }

  const category = categories.find((c) => String(c.id) === values.categoryId);

  return (
    <form
      action={action}
      noValidate
      onSubmit={(e) => {
        const result = validateProduct(values);
        if (!result.ok) {
          e.preventDefault();
          setClientErrors(result.errors);
          const first = Object.keys(result.errors)[0];
          document.getElementsByName(first)[0]?.focus();
        } else setClientErrors({});
      }}
      className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem] xl:grid-rows-[auto_1fr]"
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="imageUrl" value={values.imageUrl} />

      <Panel className="flex min-w-0 flex-col gap-6 p-5 sm:p-8">
        <CardTitle>General information</CardTitle>
        <div className="grid gap-6 md:grid-cols-2">
          <Field
            label="Product name"
            name="name"
            hint="As shoppers see it in the store."
            value={values.name}
            error={errors.name}
            onChange={(e) => set("name", e.target.value)}
          />
          <Field
            label="Web address"
            name="slug"
            value={values.slug}
            error={errors.slug}
            readOnly={mode === "edit"}
            hint={
              mode === "edit"
                ? "Fixed after creation: carts and links use it."
                : `/products/${values.slug || "…"}`
            }
            onChange={(e) => {
              setSlugTouched(true);
              set("slug", e.target.value);
            }}
          />
        </div>
        <TextareaField
          label="Description"
          name="description"
          rows={6}
          value={values.description}
          error={errors.description}
          onChange={(e) => set("description", e.target.value)}
        />
        <div className="grid gap-6 md:grid-cols-2">
          <Field
            label="Price (₦)"
            name="price"
            inputMode="decimal"
            placeholder="0"
            hint="In naira, e.g. 45000."
            value={values.price}
            error={errors.price}
            onChange={(e) => set("price", e.target.value)}
          />
          <Field
            label="Was price (₦)"
            name="compareAtPrice"
            inputMode="decimal"
            placeholder="Optional"
            value={values.compareAtPrice}
            error={errors.compareAtPrice}
            hint="Higher than the price marks it on sale."
            onChange={(e) => set("compareAtPrice", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium">Sizes offered</span>
          {category ? (
            <>
              <ul className="flex flex-wrap gap-2">
                {sizesFor(category.slug).map((size) => (
                  <li
                    key={size}
                    className="inline-flex h-10 min-w-12 items-center justify-center rounded-full border border-foreground/10 px-4 text-sm"
                  >
                    {size}
                  </li>
                ))}
                {offersCustomSize(category.slug) ? (
                  <li className="inline-flex h-10 items-center gap-1.5 rounded-full border border-primary/30 px-4 text-sm text-primary [&_svg]:size-4">
                    <Ruler aria-hidden />
                    Custom
                  </li>
                ) : null}
              </ul>
              <p className="text-sm text-foreground/60">
                Set by the {category.name} category
                {offersCustomSize(category.slug)
                  ? ". Shoppers can also order to their own measurements."
                  : "."}
              </p>
            </>
          ) : (
            <p className="text-sm text-foreground/60">
              Choose a category to see the sizes shoppers can pick.
            </p>
          )}
        </div>
      </Panel>

      <div className="flex min-w-0 flex-col gap-4 xl:row-span-2 xl:self-start">
        <Panel className="flex flex-col gap-6 p-5 sm:p-6">
          <CardTitle>Product image</CardTitle>
          <ImageUpload
            value={values.imageUrl}
            alt={values.imageAlt}
            error={errors.imageUrl}
            onChange={(url) => set("imageUrl", url)}
          />
          <Field
            label="Photo description"
            name="imageAlt"
            value={values.imageAlt}
            error={errors.imageAlt}
            hint="What the photo shows, for people using screen readers."
            onChange={(e) => set("imageAlt", e.target.value)}
          />
        </Panel>
        <Panel className="flex flex-col gap-6 p-5 sm:p-6">
          <CardTitle>Category and stock</CardTitle>
          <SelectField
            label="Category"
            name="categoryId"
            value={values.categoryId}
            error={errors.categoryId}
            hint="Decides the sizes on offer and where it shows in the shop."
            onChange={(e) => set("categoryId", e.target.value)}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <Field
            label="Units in stock"
            name="stock"
            inputMode="numeric"
            placeholder="0"
            value={values.stock}
            error={errors.stock}
            hint="At 0 it shows as sold out but stays listed."
            onChange={(e) => set("stock", e.target.value)}
          />
        </Panel>
      </div>

      <Panel className="flex flex-col gap-3 p-5 sm:p-6 xl:self-start">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/admin/products"
            className={buttonVariants({ variant: "secondary" })}
          >
            Cancel
          </Link>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            {mode === "edit" ? (
              <Link
                href={`/products/${values.slug}`}
                target="_blank"
                className={buttonVariants({ variant: "secondary" })}
              >
                View in store
                <ExternalLink aria-hidden />
              </Link>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending
                ? "Saving…"
                : mode === "create"
                  ? "Create product"
                  : "Save changes"}
            </Button>
          </div>
        </div>
        <p
          role="status"
          className={cn(
            "text-sm sm:text-right",
            state.error ? "font-medium text-primary" : "text-foreground/60",
            !(state.error ?? state.message) && "sr-only",
          )}
        >
          {state.error ?? state.message}
        </p>
      </Panel>
    </form>
  );
}
