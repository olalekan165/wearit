"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

import {
  createProduct,
  updateProduct,
  type ProductFormState,
} from "@/app/admin/(panel)/products/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, SelectField, TextareaField } from "@/components/ui/field";
import {
  slugify,
  validateProduct,
  type ProductFieldErrors,
  type ProductInput,
} from "@/lib/admin/validation";

import { ImageUpload } from "./image-upload";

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
  categories: { id: number; name: string }[];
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
      className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="imageUrl" value={values.imageUrl} />

      <div className="flex min-w-0 flex-col gap-6">
        <Field
          label="Name"
          name="name"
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
              ? "Fixed after creation, because carts and shared links use it."
              : `latpachams.com/products/${values.slug || "…"}`
          }
          onChange={(e) => {
            setSlugTouched(true);
            set("slug", e.target.value);
          }}
        />
        <TextareaField
          label="Description"
          name="description"
          rows={5}
          value={values.description}
          error={errors.description}
          onChange={(e) => set("description", e.target.value)}
        />
        <SelectField
          label="Category"
          name="categoryId"
          value={values.categoryId}
          error={errors.categoryId}
          hint={
            mode === "edit"
              ? "The category decides which sizes are offered."
              : undefined
          }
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
      </div>

      <div className="flex flex-col gap-6 xl:sticky xl:top-10 xl:self-start">
        <div className="flex flex-col gap-6 bg-surface p-6">
          <Field
            label="Price (₦)"
            name="price"
            inputMode="decimal"
            value={values.price}
            error={errors.price}
            onChange={(e) => set("price", e.target.value)}
          />
          <Field
            label="Was price (₦)"
            name="compareAtPrice"
            inputMode="decimal"
            value={values.compareAtPrice}
            error={errors.compareAtPrice}
            hint="Optional. Shows the item as on sale."
            onChange={(e) => set("compareAtPrice", e.target.value)}
          />
          <Field
            label="Units in stock"
            name="stock"
            inputMode="numeric"
            value={values.stock}
            error={errors.stock}
            onChange={(e) => set("stock", e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-3">
          <Button type="submit" disabled={pending} className="w-full">
            {pending
              ? "Saving…"
              : mode === "create"
                ? "Create product"
                : "Save changes"}
          </Button>
          <p
            role="status"
            className={
              state.error ? "text-sm font-medium" : "text-sm text-foreground/60"
            }
          >
            {state.error ?? state.message}
          </p>
          {mode === "edit" ? (
            <Link
              href={`/products/${values.slug}`}
              target="_blank"
              className={buttonVariants({
                variant: "secondary",
                className: "w-full",
              })}
            >
              View in store
              <ExternalLink aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
    </form>
  );
}
