"use client";

import { useActionState, useState } from "react";

import {
  createCategory,
  deleteCategory,
  updateCategory,
  type CategoryState,
} from "@/app/admin/(panel)/categories/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { slugify } from "@/lib/admin/validation";

import { ConfirmDelete } from "./confirm-delete";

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
        hint="Fixed once created. New categories offer sizes XS–XL and Custom."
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
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add category"}
      </Button>
      <p role="status" className="text-sm text-foreground/60">
        {state.error ?? state.message}
      </p>
    </form>
  );
}

/** One editable category: name and position save together. */
export function CategoryRow({
  category,
}: {
  category: {
    id: number;
    slug: string;
    name: string;
    position: number;
    productCount: number;
  };
}) {
  const [state, action, pending] = useActionState<CategoryState, FormData>(
    updateCategory,
    {},
  );
  const [name, setName] = useState(category.name);
  const [position, setPosition] = useState(String(category.position));
  const dirty =
    name !== category.name || position !== String(category.position);

  return (
    <li className="flex flex-col gap-4 border-b border-foreground/10 py-5">
      <form
        action={action}
        className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_7rem_auto]"
      >
        <input type="hidden" name="id" value={category.id} />
        <Field
          label="Name"
          name="name"
          value={name}
          error={state.fieldErrors?.name}
          hint={
            <>
              /{category.slug} · {category.productCount}{" "}
              {category.productCount === 1 ? "product" : "products"}
            </>
          }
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
        <div className="flex flex-col gap-2 sm:pt-7">
          <Button
            type="submit"
            size="sm"
            variant={dirty ? "primary" : "secondary"}
            disabled={pending || !dirty}
            className="h-12"
          >
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-foreground/60">
          {state.error ?? (dirty ? "" : state.message)}
        </p>
        <ConfirmDelete
          action={deleteCategory}
          id={category.id}
          label="Delete"
          question={`Delete “${category.name}”?`}
          disabled={category.productCount > 0}
          disabledReason="Move or delete its products to delete this category."
        />
      </div>
    </li>
  );
}
