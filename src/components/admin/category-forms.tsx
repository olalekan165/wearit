"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pencil, Ruler } from "lucide-react";

import {
  createCategory,
  deleteCategory,
  updateCategory,
  type CategoryState,
} from "@/app/admin/(panel)/categories/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { slugify } from "@/lib/admin/validation";
import { offersCustomSize, sizesFor } from "@/lib/products";
import { cn } from "@/lib/utils";

import { CATEGORY_COLUMNS } from "./category-columns";
import { ConfirmDelete } from "./confirm-delete";

export type AdminCategory = {
  id: number;
  slug: string;
  name: string;
  position: number;
  productCount: number;
  /** Editorial tile photo from src/content/site.ts, when there is one. */
  image?: { src: string; alt: string };
  /** Names of its products that appear in orders; these block deletion. */
  orderedProducts: string[];
};

/** The size run a category's slug gives it, as small chips. */
function SizeChips({ slug, className }: { slug: string; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {sizesFor(slug).map((size) => (
        <li
          key={size}
          className="inline-flex h-7 min-w-8 items-center justify-center rounded-full border border-foreground/10 px-2.5 text-xs"
        >
          {size}
        </li>
      ))}
      {offersCustomSize(slug) ? (
        <li className="inline-flex h-7 items-center gap-1 rounded-full border border-primary/30 px-2.5 text-xs text-primary [&_svg]:size-3">
          <Ruler aria-hidden />
          Custom
        </li>
      ) : null}
    </ul>
  );
}

export function NewCategoryForm({ nextPosition }: { nextPosition: number }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [state, action, pending] = useActionState<CategoryState, FormData>(
    async (prev, formData) => {
      const result = await createCategory(prev, formData);
      if (result.ok) {
        setName("");
        setSlug("");
        setSlugTouched(false);
      }
      return result;
    },
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-5">
      <Field
        label="Name"
        name="name"
        value={name}
        placeholder="e.g. Kaftans"
        error={state.fieldErrors?.name}
        onChange={(e) => {
          setName(e.target.value);
          if (!slugTouched) setSlug(slugify(e.target.value));
        }}
      />
      <Field
        label="Web address"
        name="slug"
        value={slug}
        error={state.fieldErrors?.slug}
        hint={`/products?category=${slug || "…"} · fixed once created`}
        onChange={(e) => {
          setSlugTouched(true);
          setSlug(e.target.value);
        }}
      />
      <Field
        label="Position"
        name="position"
        inputMode="numeric"
        defaultValue={nextPosition}
        key={nextPosition}
        error={state.fieldErrors?.position}
        hint="Lower numbers show first in the store."
      />
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Sizes it will offer</span>
        <SizeChips slug={slug} />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add category"}
      </Button>
      <p
        role="status"
        className={cn(
          "text-sm",
          state.error ? "font-medium text-primary" : "text-foreground/60",
          !(state.error ?? state.message) && "sr-only",
        )}
      >
        {state.error ?? state.message}
      </p>
    </form>
  );
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function deleteQuestion({ name, productCount }: AdminCategory) {
  return productCount === 0
    ? `Delete “${name}”? It disappears from the store.`
    : `Delete “${name}” and its ${plural(productCount, "product")}? They all disappear from the store, and this can’t be undone.`;
}

function blockedReason(ordered: string[]) {
  const shown = ordered.slice(0, 3).join(", ");
  const more = ordered.length > 3 ? ` and ${ordered.length - 3} more` : "";
  return `${plural(ordered.length, "product")} in this category ${ordered.length === 1 ? "has" : "have"} been ordered (${shown}${more}), so it can’t be deleted. Move ${ordered.length === 1 ? "it" : "them"} to another category first, or set stock to 0 to stop selling.`;
}

/** One category: a summary row that opens into an edit form. */
export function CategoryRow({ category }: { category: AdminCategory }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<CategoryState, FormData>(
    async (prev, formData) => {
      const result = await updateCategory(prev, formData);
      if (result.ok) setEditing(false);
      return result;
    },
    {},
  );
  const [name, setName] = useState(category.name);
  const [position, setPosition] = useState(String(category.position));
  const dirty =
    name !== category.name || position !== String(category.position);
  const editId = `category-${category.id}-edit`;

  function cancel() {
    setName(category.name);
    setPosition(String(category.position));
    setEditing(false);
  }

  return (
    <li className="border-b border-foreground/10 last:border-b-0">
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-3 py-4",
          CATEGORY_COLUMNS,
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative grid aspect-square w-12 shrink-0 place-items-center overflow-hidden bg-surface font-accent text-xl text-foreground/50">
            {category.image ? (
              <Image
                src={category.image.src}
                alt=""
                fill
                sizes="48px"
                className="object-cover"
              />
            ) : (
              category.name.charAt(0)
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium">{category.name}</span>
            <span className="block truncate text-sm text-foreground/60">
              /{category.slug}
            </span>
          </span>
        </div>
        <div className="order-last col-span-2 flex gap-3 text-sm md:order-none md:col-span-1 md:flex-col md:gap-0.5">
          <Link
            href={`/admin/products?category=${category.slug}`}
            className="w-fit text-foreground/70 underline-offset-4 hover:text-foreground hover:underline"
          >
            <span className="tabular-nums">{category.productCount}</span>{" "}
            {category.productCount === 1 ? "product" : "products"}
          </Link>
          <span className="text-foreground/50 tabular-nums">
            Position {category.position}
          </span>
        </div>
        <SizeChips
          slug={category.slug}
          className="order-last col-span-2 md:order-none md:col-span-1"
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            variant={editing ? "selected" : "secondary"}
            aria-expanded={editing}
            aria-controls={editId}
            onClick={() => (editing ? cancel() : setEditing(true))}
          >
            <Pencil aria-hidden />
            Edit
            <span className="sr-only"> {category.name}</span>
          </Button>
        </div>
      </div>

      {state.message && !editing && !dirty ? (
        <p role="status" className="px-3 pb-4 text-sm text-foreground/60">
          {state.message}
        </p>
      ) : null}

      {editing ? (
        <div
          id={editId}
          className="mx-3 mb-4 flex flex-col gap-4 rounded-2xl bg-surface p-4 sm:p-5"
        >
          <form
            action={action}
            className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]"
          >
            <input type="hidden" name="id" value={category.id} />
            <Field
              label="Name"
              name="name"
              value={name}
              error={state.fieldErrors?.name}
              onChange={(e) => setName(e.target.value)}
            />
            <Field
              label="Position"
              name="position"
              inputMode="numeric"
              value={position}
              error={state.fieldErrors?.position}
              onChange={(e) => setPosition(e.target.value)}
            />
            <p className="text-sm text-foreground/60 sm:col-span-2">
              The web address /{category.slug} is fixed: carts, links and its
              sizes depend on it.
            </p>
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Button type="submit" size="sm" disabled={pending || !dirty}>
                {pending ? "Saving…" : "Save changes"}
              </Button>
              <Button size="sm" variant="secondary" onClick={cancel}>
                Cancel
              </Button>
              {state.error ? (
                <p role="alert" className="text-sm font-medium text-primary">
                  {state.error}
                </p>
              ) : null}
            </div>
          </form>
          <div className="border-t border-foreground/10 pt-4">
            <ConfirmDelete
              action={deleteCategory}
              id={category.id}
              label="Delete category"
              question={deleteQuestion(category)}
              disabled={category.orderedProducts.length > 0}
              disabledReason={blockedReason(category.orderedProducts)}
            />
          </div>
        </div>
      ) : null}
    </li>
  );
}
