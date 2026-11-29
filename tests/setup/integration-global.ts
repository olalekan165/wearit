import {
  ensureTestDatabase,
  migrateTestDatabase,
  testDatabaseUrl,
} from "./test-db";

/** Once per run: create the local test database and apply migrations. */
export default async function setup() {
  const url = testDatabaseUrl();
  await ensureTestDatabase(url);
  await migrateTestDatabase(url);
}
