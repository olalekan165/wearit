/**
 * The test database: local Postgres only, never the shop's real database.
 * Used by Vitest (integration) and Playwright (e2e) setup. Deliberately free
 * of "server-only" imports so plain Node can run it.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

export const DEFAULT_TEST_DATABASE_URL =
  "postgres://latpachams:latpachams@localhost:5432/latpachams_test";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/**
 * TEST_DATABASE_URL, checked. Refuses anything that isn't a local database
 * whose name ends in "_test", so a mistyped env var can't wipe the shop.
 */
export function testDatabaseUrl(
  value = process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL,
) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("TEST_DATABASE_URL is not a valid URL.");
  }
  const name = url.pathname.replace(/^\//, "");
  if (!LOCAL_HOSTS.has(url.hostname) || !name.endsWith("_test")) {
    throw new Error(
      `Refusing to run tests against "${url.hostname}/${name}". ` +
        "TEST_DATABASE_URL must be a local database whose name ends in _test.",
    );
  }
  return value;
}

/** Creates the test database on the same server if it doesn't exist. */
export async function ensureTestDatabase(url = testDatabaseUrl()) {
  const target = new URL(url);
  const name = target.pathname.replace(/^\//, "");
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const sql = postgres(admin.toString(), { max: 1, onnotice: () => {} });
  try {
    const [row] = await sql`select 1 from pg_database where datname = ${name}`;
    if (!row) await sql.unsafe(`create database "${name.replace(/"/g, "")}"`);
  } finally {
    await sql.end();
  }
}

/** Applies the committed migrations in drizzle/ (never `push`). */
export async function migrateTestDatabase(url = testDatabaseUrl()) {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
  } finally {
    await sql.end();
  }
}

/** Empties every table in the public schema and resets identities. */
export async function truncateAll(url = testDatabaseUrl()) {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const tables = await sql<{ name: string }[]>`
      select tablename as name from pg_tables where schemaname = 'public'`;
    if (tables.length > 0)
      await sql.unsafe(
        `truncate ${tables.map((t) => `"${t.name}"`).join(", ")} restart identity cascade`,
      );
  } finally {
    await sql.end();
  }
}
