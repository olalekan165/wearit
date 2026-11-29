import { expect, test } from "@playwright/test";

import { signIn, signInOwner } from "./helpers";

const NEW_STAFF = { email: "temi@e2e.test", password: "Temi-Password-123" };

test("an owner adds, deactivates, reactivates and deletes a staff member", async ({
  page,
  browser,
}) => {
  await signInOwner(page);
  await page.goto("/admin/staff");
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Add staff member" }) });
  await form.getByLabel("Name").fill("Temi Manager");
  await form.getByLabel("Email").fill(NEW_STAFF.email);
  await form.getByLabel("Password", { exact: true }).fill(NEW_STAFF.password);
  await form.getByLabel("Confirm password").fill("Temi-Password-124");
  await form.getByRole("button", { name: "Add staff member" }).click();
  await expect(page.getByText("The passwords don't match.")).toBeVisible();

  await form.getByLabel("Password", { exact: true }).fill(NEW_STAFF.password);
  await form.getByLabel("Confirm password").fill(NEW_STAFF.password);
  await form.getByRole("button", { name: "Add staff member" }).click();
  await expect(page.getByText(/Temi Manager can now sign in/)).toBeVisible();

  // Temi signs in with the chosen password.
  const temi = await (await browser.newContext()).newPage();
  await signIn(temi, NEW_STAFF);

  // Deactivating signs Temi out on the next request.
  await page.getByRole("button", { name: "Manage Temi Manager" }).click();
  await page.getByRole("button", { name: "Deactivate" }).click();
  await expect(page.getByText("Deactivated and signed out.")).toBeVisible();
  await temi.goto("/admin/orders");
  await expect(temi).toHaveURL(/\/admin\/login/);

  await page.getByRole("button", { name: "Reactivate" }).click();
  await expect(page.getByText("Reactivated.")).toBeVisible();

  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(
    page.getByRole("button", { name: "Manage Temi Manager" }),
  ).toHaveCount(0);

  // A deleted account can't sign in again (fresh session, as a person would).
  const later = await (await browser.newContext()).newPage();
  await later.goto("/admin/login");
  await later.waitForLoadState("networkidle");
  await later.getByLabel("Email address").fill(NEW_STAFF.email);
  await later.getByLabel("Password", { exact: true }).fill(NEW_STAFF.password);
  await later.getByRole("button", { name: "Sign in" }).click();
  // A failed sign-in is deliberately slow (password hash plus a fixed delay).
  await expect(later.getByText("Email or password is incorrect.")).toBeVisible({
    timeout: 15_000,
  });
});

test("owners can't delete their own account", async ({ page }) => {
  await signInOwner(page);
  await page.goto("/admin/staff");
  await page.getByRole("button", { name: "Manage Olu Owner" }).click();
  await expect(
    page.getByText("You can’t delete your own account. Ask another owner."),
  ).toBeVisible();
});
