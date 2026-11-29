/**
 * Prepares the local test database for end-to-end tests, before the app is
 * built (the build prerenders from it): migrate, empty, seed the sample
 * catalogue, add a marker product and staff accounts. Run with
 * `tsx --conditions=react-server` so "server-only" imports resolve.
 */
import { execFileSync } from "node:child_process";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";

import {
  ensureTestDatabase,
  migrateTestDatabase,
  testDatabaseUrl,
  truncateAll,
} from "../setup/test-db";
import { MARKER_SLUG, STAFF } from "./constants";

const url = testDatabaseUrl();
await ensureTestDatabase(url);
await migrateTestDatabase(url);
await truncateAll(url);

// The sample catalogue, through the real seed script.
execFileSync("npx", ["tsx", "src/db/seed.ts"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url },
});

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema, casing: "snake_case" });
const [tops] = await db
  .select({ id: schema.categories.id })
  .from(schema.categories)
  .where(eq(schema.categories.slug, "tops"));
// Exists only in the test database: specs check it to prove the server
// isn't reading the shop's real database.
await db.insert(schema.products).values({
  slug: MARKER_SLUG,
  name: "E2E Marker Tee",
  description: "Only exists in the end-to-end test database.",
  categoryId: tops.id,
  priceCents: 2_000_000,
  stockQuantity: 50,
  imageUrl:
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=75",
  imageAlt: "Plain white tee",
});
for (const staff of Object.values(STAFF))
  await db.insert(schema.adminUsers).values({
    email: staff.email,
    name: staff.name,
    role: staff.role,
    passwordHash: await hashPassword(staff.password),
  });
await client.end();
console.log("E2E database ready.");
