import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { db } from "@/db";
import { deleteCategoryCascade, listOrderedProducts } from "@/db/admin";
import { categories, products } from "@/db/schema";

import { makeCategory, makeProduct, placePaidOrder } from "../setup/fixtures";

describe("deleteCategoryCascade", () => {
  it("deletes the category and all its products", async () => {
    const category = await makeCategory({ slug: "kaftans" });
    await makeProduct({ categoryId: category.id });
    await makeProduct({ categoryId: category.id });
    const other = await makeCategory({ slug: "tops" });
    const keep = await makeProduct({ categoryId: other.id });

    expect(await deleteCategoryCascade(category.id)).toBe("deleted");
    expect(
      await db.select().from(categories).where(eq(categories.id, category.id)),
    ).toEqual([]);
    expect(await db.select({ id: products.id }).from(products)).toEqual([
      { id: keep.id },
    ]);
  });

  it("is refused while any product in it has been ordered", async () => {
    const category = await makeCategory({ slug: "tops" });
    await makeProduct({ categoryId: category.id, slug: "tee" });
    await makeProduct({ categoryId: category.id, slug: "never-ordered" });
    await placePaidOrder([{ slug: "tee", size: "M", quantity: 1 }]);

    expect(await deleteCategoryCascade(category.id)).toBe("has-orders");
    expect(
      await db
        .select()
        .from(products)
        .where(eq(products.categoryId, category.id)),
    ).toHaveLength(2);
    expect((await listOrderedProducts(category.id)).map((p) => p.name)).toEqual(
      ["tee"],
    );
  });

  it("reports a missing category", async () => {
    expect(await deleteCategoryCascade(999)).toBe("not-found");
  });
});
