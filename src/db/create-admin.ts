/**
 * Creates the first owner account, or resets a password with --reset.
 * Run with `npm run admin:create` (or `npm run admin:create -- --reset`).
 * Safe to re-run: an existing email is never duplicated.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/auth/password";

import * as schema from "./schema";
import { adminSessions, adminUsers } from "./schema";

// Not "./index": that module is meant for Next.js.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema, casing: "snake_case" });

const reset = process.argv.includes("--reset");

// Output stream that can be muted while a password is typed.
let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });

async function ask(question: string) {
  return (await rl.question(question)).trim();
}

async function askPassword(question: string) {
  process.stdout.write(question);
  muted = true;
  const answer = await rl.question("");
  muted = false;
  process.stdout.write("\n");
  return answer;
}

async function main() {
  const email = (await ask("Email: ")).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("That isn't a valid email address.");

  const existing = await db.query.adminUsers.findFirst({
    where: eq(adminUsers.email, email),
  });
  if (reset && !existing) throw new Error("No admin with that email.");
  if (!reset && existing)
    throw new Error(
      "An admin with that email already exists. Use --reset to set a new password.",
    );

  const name = reset ? existing!.name : await ask("Name: ");
  if (!reset && name.length < 2) throw new Error("Enter a name.");

  const password = await askPassword(
    `Password (at least ${MIN_PASSWORD_LENGTH} characters): `,
  );
  if (password.length < MIN_PASSWORD_LENGTH)
    throw new Error(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  if ((await askPassword("Repeat password: ")) !== password)
    throw new Error("The passwords don't match.");

  const passwordHash = await hashPassword(password);
  if (reset) {
    await db.transaction(async (tx) => {
      await tx
        .update(adminUsers)
        .set({ passwordHash, active: true })
        .where(eq(adminUsers.id, existing!.id));
      await tx
        .delete(adminSessions)
        .where(eq(adminSessions.adminUserId, existing!.id));
    });
    console.log(`Password reset for ${email}. Other sessions were signed out.`);
  } else {
    await db.insert(adminUsers).values({
      email,
      name,
      role: "owner",
      passwordHash,
    });
    console.log(`Owner account created for ${email}. Sign in at /admin.`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await client.end();
  });
