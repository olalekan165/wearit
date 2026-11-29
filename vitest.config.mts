import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// "server-only" throws outside Next's server bundle; in tests it's a no-op.
const serverOnly = fileURLToPath(
  new URL("./tests/setup/empty-module.ts", import.meta.url),
);

// Integration tests point the app's DATABASE_URL at the local test database.
// tests/setup/test-db.ts refuses anything that isn't a local *_test database,
// before any test runs (global setup) and again in every test file.
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgres://latpachams:latpachams@localhost:5432/latpachams_test";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: { "server-only": serverOnly },
  },
  test: {
    environment: "node",
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["tests/unit/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          env: { DATABASE_URL: testDatabaseUrl },
          globalSetup: ["tests/setup/integration-global.ts"],
          setupFiles: ["tests/setup/integration-each.ts"],
          // One database, so test files run one at a time.
          fileParallelism: false,
        },
      },
    ],
  },
});
