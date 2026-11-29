import { expect, test, type Page } from "@playwright/test";

import { MARKER_SLUG } from "./constants";
import { orderFor, stockOf } from "./db";
import { visible } from "./helpers";

const MEASUREMENTS = {
  Bust: "36",
  Waist: "30",
  Hips: "40.5",
  Height: "66",
  "Dress / trouser length": "45",
};

async function fillCheckout(page: Page, email: string) {
  await page.goto("/checkout");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Full name").fill("Ada Shopper");
  await page.getByLabel("Phone").fill("0801 234 5678");
  await page.getByLabel("Street address").fill("1 Test Street");
  await page.getByLabel("City or town").fill("Ikeja");
  await page.getByLabel("State").selectOption("Lagos");
  await page.getByRole("button", { name: /^Pay / }).click();
}

test("a shopper buys a ready-made size and a made-to-measure piece", async ({
  page,
}) => {
  const before = await stockOf(MARKER_SLUG);
  await page.goto(`/products/${MARKER_SLUG}`);

  await visible(page.getByRole("button", { name: "M", exact: true })).click();
  await visible(page.getByRole("button", { name: "Add to cart" })).click();

  await visible(
    page.getByRole("button", { name: "Custom", exact: true }),
  ).click();
  for (const [label, value] of Object.entries(MEASUREMENTS))
    await visible(page.getByLabel(label, { exact: true })).fill(value);
  await visible(page.getByRole("button", { name: "Add to cart" })).click();

  await page.goto("/cart");
  await expect(page.getByText("Hips 40.5″").first()).toBeVisible();

  await fillCheckout(page, "ada@e2e.test");
  await expect(page).toHaveURL(/\/checkout\/complete\?reference=LTP-/);
  await expect(
    page.getByRole("heading", { name: /Order confirmed/ }),
  ).toBeVisible();

  const order = await orderFor("ada@e2e.test");
  expect(order).toMatchObject({
    status: "paid",
    fulfilment_status: "new",
    needs_attention: false,
  });
  expect(await stockOf(MARKER_SLUG)).toBe(before - 2);
});

test("a payment for the wrong amount isn't accepted", async ({ page }) => {
  const before = await stockOf(MARKER_SLUG);
  await page.goto(`/products/${MARKER_SLUG}`);
  await visible(page.getByRole("button", { name: "L", exact: true })).click();
  await visible(page.getByRole("button", { name: "Add to cart" })).click();

  // The Paystack mock reports 1 naira less for "+mismatch" emails.
  await fillCheckout(page, "ada+mismatch@e2e.test");
  await expect(page).toHaveURL(/\/checkout\/complete/);
  await expect(
    page.getByRole("heading", { name: /Order confirmed/ }),
  ).toHaveCount(0);

  expect((await orderFor("ada+mismatch@e2e.test")).status).toBe("pending");
  expect(await stockOf(MARKER_SLUG)).toBe(before);
});
