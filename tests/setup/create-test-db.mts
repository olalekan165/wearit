/** `npm run test:db`: create the local test database and apply migrations. */
import {
  ensureTestDatabase,
  migrateTestDatabase,
  testDatabaseUrl,
} from "./test-db";

const url = testDatabaseUrl();
await ensureTestDatabase(url);
await migrateTestDatabase(url);
console.log(`Test database ready: ${new URL(url).pathname.slice(1)}`);
