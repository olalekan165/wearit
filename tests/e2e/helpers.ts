import { expect, type Page } from "@playwright/test";

import { STAFF } from "./constants";

export async function signIn(
  page: Page,
  who: { email: string; password: string },
) {
  await page.goto("/admin/login");
  // Wait for the form to hydrate, so the click runs the Server Action.
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email address").fill(who.email);
  await page.getByLabel("Password", { exact: true }).fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

export const signInOwner = (page: Page) => signIn(page, STAFF.owner);

/** The product page renders some controls twice (mobile and desktop). */
export const visible = <T extends { filter: (o: { visible: boolean }) => T }>(
  locator: T,
) => locator.filter({ visible: true });

export async function hasNoSidewaysScroll(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
}
