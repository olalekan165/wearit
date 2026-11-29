import { expect, test } from "@playwright/test";

import { MARKER_SLUG } from "./constants";
import { hasNoSidewaysScroll, signInOwner } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

const STORE = [
  "/",
  "/products",
  `/products/${MARKER_SLUG}`,
  "/new-arrivals",
  "/search",
  "/cart",
  "/checkout",
];
const ADMIN = [
  "/admin",
  "/admin/orders",
  "/admin/products",
  "/admin/products/new",
  "/admin/categories",
  "/admin/staff",
];

test("store pages fit a phone screen", async ({ page }) => {
  for (const path of [...STORE, "/admin/login"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await hasNoSidewaysScroll(page), path).toBe(true);
  }
});

test("admin pages fit a phone screen", async ({ page }) => {
  await signInOwner(page);
  for (const path of ADMIN) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await hasNoSidewaysScroll(page), path).toBe(true);
  }
});
