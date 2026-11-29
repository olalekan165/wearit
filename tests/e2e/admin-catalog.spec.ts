import { expect, test } from "@playwright/test";

import { insertOrder, sql } from "./db";
import { signInOwner, visible } from "./helpers";

// 1×1 PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

test("a product is created, edited, shown in the store and deleted", async ({
  page,
}) => {
  // The browser uploads straight to Cloudinary; answer for it instead.
  await page.route("https://api.cloudinary.com/**", (route) =>
    route.fulfill({
      json: {
        secure_url:
          "https://res.cloudinary.com/e2e-cloud/image/upload/v1/latpachams/products/e2e.png",
      },
    }),
  );
  await signInOwner(page);
  await page.goto("/admin/products/new");

  await page.getByLabel("Product name").fill("E2E Ankara Shirt");
  await page
    .getByLabel("Description", { exact: true })
    .fill("A bold shirt made for end-to-end tests.");
  await page.getByLabel("Price (₦)", { exact: true }).fill("21000");
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "shirt.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText(/Uploading/)).toHaveCount(0);
  await page
    .getByLabel("Photo description")
    .fill("Ankara print shirt on a hanger");
  await page
    .getByLabel("Category", { exact: true })
    .selectOption({ label: "Tops" });
  await page.getByLabel("Units in stock").fill("7");
  await page.getByRole("button", { name: "Create product" }).click();

  await expect(page).toHaveURL(/\/admin\/products\/\d+\?created=1/);
  await expect(page.getByText("Product created and on sale.")).toBeVisible();

  // Next keeps the previous page mounted but hidden, so target what's visible.
  await visible(page.getByLabel("Price (₦)", { exact: true })).fill("25000");
  await visible(page.getByRole("button", { name: "Save changes" })).click();
  await expect(page.getByText(/Saved/)).toBeVisible();

  // The store shows the change straight away (catalogue cache tag updated).
  const store = await page.context().newPage();
  await store.goto("/products/e2e-ankara-shirt");
  await expect(store.getByText("₦25,000").first()).toBeVisible();
  await store.close();

  await visible(page.getByRole("button", { name: "Delete product" })).click();
  await visible(page.getByRole("button", { name: "Yes, delete" })).click();
  await expect(page).toHaveURL(/\/admin\/products\?deleted=1/);
  const [left] =
    await sql`select count(*)::int as n from products where slug = 'e2e-ankara-shirt'`;
  expect(left.n).toBe(0);
});

test("deleting a category takes its products with it", async ({ page }) => {
  await signInOwner(page);
  await page.goto("/admin/categories");
  await page.getByLabel("Name", { exact: true }).last().fill("E2E Kaftans");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("“E2E Kaftans” added.")).toBeVisible();

  const [category] = await sql<
    { id: number }[]
  >`select id from categories where slug = 'e2e-kaftans'`;
  await sql`insert into products (slug, name, description, category_id, price_cents, stock_quantity, image_url, image_alt)
    values ('e2e-kaftan', 'E2E Kaftan', 'Test kaftan for e2e.', ${category.id}, 3000000, 2,
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab', 'Kaftan')`;
  await page.reload();

  await page.getByRole("button", { name: "Edit E2E Kaftans" }).click();
  await page.getByRole("button", { name: "Delete category" }).click();
  await expect(
    page.getByText("Delete “E2E Kaftans” and its 1 product?"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(
    page.getByRole("button", { name: "Edit E2E Kaftans" }),
  ).toHaveCount(0);
  const [left] =
    await sql`select count(*)::int as n from products where slug = 'e2e-kaftan'`;
  expect(left.n).toBe(0);
});

test("a category with ordered products can't be deleted", async ({ page }) => {
  const [product] = await sql<{ slug: string }[]>`
    select p.slug from products p join categories c on c.id = p.category_id
    where c.slug = 'bottoms' order by p.id limit 1`;
  await insertOrder({ slug: product.slug });
  await signInOwner(page);
  await page.goto("/admin/categories");
  await page.getByRole("button", { name: "Edit Bottoms" }).click();
  await expect(page.getByText(/been ordered/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Delete category" }),
  ).toHaveCount(0);
});
