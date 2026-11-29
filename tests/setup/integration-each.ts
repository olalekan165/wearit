import { beforeEach } from "vitest";

import { testDatabaseUrl, truncateAll } from "./test-db";

// Belt and braces: the app's db module reads DATABASE_URL, which the config
// sets to the test database. Stop here if anything changed that.
testDatabaseUrl(process.env.DATABASE_URL);

// Every test starts from empty tables.
beforeEach(async () => {
  await truncateAll(process.env.DATABASE_URL);
});
