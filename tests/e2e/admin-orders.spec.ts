import { expect, test } from "@playwright/test";

import { insertOrder, stockOf } from "./db";
import { signInOwner } from "./helpers";

test("an order moves through every stage and keeps its history", async ({
  page,
}) => {
  const { reference } = await insertOrder({ slug: "essential-crew-tee" });
  await signInOwner(page);
  await page.goto(`/admin/orders/${reference}`);

  for (const action of ["Start production", "Mark ready to ship"]) {
    await page.getByRole("button", { name: action }).click();
    await expect(page.getByRole("button", { name: action })).toHaveCount(0);
  }
  await page.getByLabel(/Note/).fill("GIG Logistics, tracking GIG123");
  await page.getByRole("button", { name: "Mark shipped" }).click();
  await expect(
    page.getByText("GIG Logistics, tracking GIG123").first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark delivered" }).click();
  await expect(page.getByText("Delivered. Nothing more to do.")).toBeVisible();

  const history = page.locator("section", {
    has: page.getByRole("heading", { name: "History" }),
  });
  for (const step of [
    "New → In production",
    "In production → Ready to ship",
    "Ready to ship → Shipped",
    "Shipped → Delivered",
  ])
    await expect(history.getByText(step)).toBeVisible();
});

test("cancelling a paid order returns its stock", async ({ page }) => {
  const slug = "essential-crew-tee";
  const before = await stockOf(slug);
  const { reference } = await insertOrder({ slug, quantity: 2 });
  expect(await stockOf(slug)).toBe(before - 2);

  await signInOwner(page);
  await page.goto(`/admin/orders/${reference}`);
  await page.getByRole("button", { name: /Cancel order/ }).click();
  await page.getByRole("button", { name: /Yes, cancel/ }).click();
  await expect(page.getByText(/Stock was returned to the shop/)).toBeVisible();
  expect(await stockOf(slug)).toBe(before);
});

test("orders can be found by product name", async ({ page }) => {
  await insertOrder({ slug: "satin-bomber-jacket", email: "search@e2e.test" });
  await signInOwner(page);
  await page.goto("/admin/orders?q=bomber");
  await expect(
    page.getByRole("link", { name: /Satin Bomber Jacket/ }).first(),
  ).toBeVisible();
});
