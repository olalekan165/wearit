import { defineConfig, devices } from "@playwright/test";

import { BASE_URL } from "./tests/e2e/constants";

/**
 * End-to-end tests against a production build on port 3100, using the local
 * test database and a Paystack mock. Nothing reaches Paystack, Cloudinary or
 * the shop's real database.
 */
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgres://latpachams:latpachams@localhost:5432/latpachams_test";

const appEnv = {
  // process.env wins over .env.local, so these override the real settings.
  DATABASE_URL: testDatabaseUrl,
  TEST_DATABASE_URL: testDatabaseUrl,
  NEXT_PUBLIC_SITE_URL: BASE_URL,
  PAYSTACK_API_BASE: "http://localhost:4010",
  PAYSTACK_SECRET_KEY: "sk_test_e2e",
  // Fake Cloudinary account: tests answer the browser's upload themselves.
  CLOUDINARY_CLOUD_NAME: "e2e-cloud",
  CLOUDINARY_API_KEY: "e2e-key",
  CLOUDINARY_API_SECRET: "e2e-secret",
};

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  // Specs share one database and some change stock, so run them in order.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    // Local runs use the installed Chrome; CI installs Playwright's Chromium.
    channel: process.env.CI ? undefined : "chrome",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
  ],
  webServer: [
    {
      command: "npx tsx tests/e2e/paystack-mock.ts",
      url: "http://localhost:4010/health",
      env: { PAYSTACK_SECRET_KEY: appEnv.PAYSTACK_SECRET_KEY },
      reuseExistingServer: !process.env.CI,
    },
    {
      // Prepare the database first: the build prerenders from it.
      command:
        "npx tsx --conditions=react-server tests/e2e/prepare.mts && npx next build && npx next start -p 3100",
      url: `${BASE_URL}/products/e2e-marker-tee`,
      env: appEnv,
      timeout: 300_000,
      reuseExistingServer: false,
      stdout: "pipe",
    },
  ],
});
