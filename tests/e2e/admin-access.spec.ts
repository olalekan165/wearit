import { expect, test } from "@playwright/test";

import { STAFF } from "./constants";
import { signIn } from "./helpers";

test("signed-out visitors are sent to the login page", async ({ page }) => {
  for (const path of [
    "/admin",
    "/admin/orders",
    "/admin/products/new",
    "/admin/staff",
  ]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/admin\/login/);
  }
});

test("a wrong password gets one generic message", async ({ page }) => {
  await page.goto("/admin/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email address").fill(STAFF.owner.email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();

  await page.getByLabel("Email address").fill("nobody@e2e.test");
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
});

test("signing in returns to the page that was asked for", async ({ page }) => {
  await page.goto("/admin/categories");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email address").fill(STAFF.owner.email);
  await page.getByLabel("Password", { exact: true }).fill(STAFF.owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/categories$/);
});

test("managers can't open the staff page", async ({ page }) => {
  await signIn(page, STAFF.manager);
  await expect(page.getByRole("link", { name: "Staff" })).toHaveCount(0);
  // The panel streams behind a loading screen, so forbidden() can't change
  // the HTTP status; what matters is that none of the page is shown.
  await page.goto("/admin/staff");
  await expect(
    page.getByText("Ask the shop owner if you need it."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Add staff member" }),
  ).toHaveCount(0);
  await expect(page.getByText(STAFF.owner.email)).toHaveCount(0);
});
