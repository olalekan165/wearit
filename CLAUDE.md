# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Scope

Latpachams is an ecommerce storefront in early setup. The catalogue (categories, products, stock) is in PostgreSQL via Drizzle ORM. The cart lives in the browser only (localStorage via `useCart()` in `src/lib/cart.ts`; it stores slug, size, quantity and, for the "Custom" size, measurements in inches, and prices come from the catalogue). Guest checkout is paid through Paystack and recorded in `orders`/`order_items`. Staff manage products, categories, orders (fulfilment stages) and staff accounts at `/admin`, with Owner and Manager roles. Customer accounts, order history for shoppers, refunds, emails, wishlists, reviews and product variants are deliberately not built yet. Don't add them unless asked.

## Database

- Keep the schema minimal: no variants, image tables, warehouses or stock tables until asked. Stock is one `stock_quantity` column on `products`.
- The store sells in Naira (NGN). Money is integer minor units (kobo) everywhere, never `numeric` or floats; the `_cents` columns hold kobo. `formatPrice()` expects minor units and shows whole naira.
- Stock states (in stock, low, sold out) are derived by `stockStatus()`, never stored.
- Schema changes: `npm run db:generate`, commit the SQL in `drizzle/`, then `npm run db:migrate`. Never `drizzle-kit push`, and never edit a migration that has been applied.
- Production is Vercel (deploys `main`) on the Neon database. Run `npm run db:migrate` against Neon **before** merging a change that adds a migration, or the live site breaks on the missing columns.
- The storefront reads the catalogue only through `src/db/queries.ts` (`"use cache"` + the `catalog` tag). Every catalogue write (admin actions, stock returned on cancel) must call `updateTag(CATALOG_TAG)`, or pages stay stale for up to an hour.
- Client components never import `@/db`. Pass them plain `Product`/`Category` props.
- Editorial copy and imagery stay in `src/content/site.ts`, not the database.
- The seed upserts by slug. Keep it safe to re-run.

## Admin

- Every admin page and Server Action calls `requireAdmin(permission)` (`src/lib/auth/session.ts`) first. `src/proxy.ts` only redirects visitors with no cookie; it is not the security check. Role permissions live in `src/lib/auth/permissions.ts`.
- Admin reads and writes go through `src/db/admin.ts`, deliberately uncached.
- Product and category slugs are fixed after creation: carts, links and `sizesFor()`/`offersCustomSize()` depend on them.
- Fulfilment changes go only through `advanceFulfilment()` (conditional on the current stage, writes `order_events`). Allowed moves are in `src/lib/fulfilment.ts`; orders with a Custom line can't skip production.
- Product photos are uploaded from the browser straight to Cloudinary with a server-made signature (`src/lib/cloudinary.ts`). Neon stores only the URL. `CLOUDINARY_API_SECRET` is server-only.
- The first owner is created with `npm run admin:create` (`-- --reset` to reset a password). Owners add other staff in `/admin/staff`.

## Payments

- Never trust amounts from the browser. `startCheckout` takes only slug, size and quantity, and `priceCart()` re-prices them from an uncached read.
- An order is paid only after `verifyTransaction()` or a signed webhook, and only through `finalizeOrder()`. It checks the amount and currency, and it is idempotent: the callback and the webhook can both run.
- Catalogue revalidation after a payment happens in the route handlers (`/checkout/callback`, `/api/webhooks/paystack`), never during render.
- `PAYSTACK_SECRET_KEY` is server-only. There is no public key, because checkout redirects to Paystack's hosted page.

## Testing

- `npm test` runs the unit and integration tests (Vitest). `npm run test:e2e` runs Playwright against a production build on port 3100. Both need the local Postgres from `npm run db:up`; `npm run test:db` creates and migrates the test database.
- Tests only use `TEST_DATABASE_URL`, which must be a **local** database whose name ends in `_test` (`tests/setup/test-db.ts` refuses anything else). Never point tests at Neon.
- Integration tests call the real functions (`priceCart`, `finalizeOrder`, `advanceFulfilment`, …) against a database emptied before each test. Fixtures are in `tests/setup/fixtures.ts`.
- E2E tests use the Paystack mock in `tests/e2e/paystack-mock.ts` (via `PAYSTACK_API_BASE`) and fake Cloudinary settings; `tests/e2e/prepare.mts` seeds the test database before the build. A marker product that exists only there proves the server isn't reading the real database.
- Any change to checkout, payment, stock or fulfilment comes with a test. Keep code that's worth testing in plain modules (`src/lib`, `src/db`), not in components or Server Actions.
- CI (`.github/workflows/ci.yml`) runs lint, typecheck, formatting, all tests and the build on every push. It needs no secrets.

## Logging

- Server errors are logged by `src/instrumentation.ts` (`onRequestError`) as one JSON line with `event: "request_error"`. It logs the path without the query string and never logs headers.
- Use `logError(event, error, details)` / `logWarn` from `src/lib/log.ts` for anything worth finding later (e.g. `payment_amount_mismatch`, `order_paid_short_stock`, `paystack_initialize_failed`, `paystack_verify_failed`, `webhook_bad_signature`). Pass references and ids, never secrets, cookies or customer contact details.
- On Vercel: Project → Logs, then search for `event` or the event name. A monitoring service (e.g. Sentry) would plug into `src/lib/log.ts` and `src/instrumentation.ts`.

## Gotchas

- The storefront lives in the `src/app/(store)` route group, which owns the header and footer. `src/app/layout.tsx` only sets up `<html>`/`<body>`, so `src/app/not-found.tsx` renders the store chrome itself.

- `cacheComponents` is enabled in `next.config.ts`. Any read of per-request or time-varying values (`new Date()`, cookies, headers, uncached fetches) must use `"use cache"` or sit inside `<Suspense>`, or `next build` fails at prerender. `npm run dev` often misses this, so verify with `npm run build`.
- Tailwind v4 has no `tailwind.config.js`. Theme tokens live in `src/app/globals.css` (`@theme inline`).
- `LayoutProps<"/">` / `PageProps` are global types that Next.js generates. Don't import them. After adding a route, run `npx next typegen` so `tsc` knows it.
- `next build` prerenders from the database, so Postgres must be running (`npm run db:up`) or it fails with `ECONNREFUSED`.
- In `next dev`, cached catalogue reads persist until the server restarts, so a direct SQL change won't show until then.

## Conventions

- Store name, description and nav links come from `siteConfig` (`src/config/site.ts`). Don't hard-code them in components.
- Use the theme tokens with opacity (`text-foreground/70`, `border-foreground/10`) rather than fixed palette colors, so dark mode keeps working without `dark:` variants.
- Components that accept `className` merge it with `cn()` from `src/lib/utils.ts`.
- Design system tokens and rules are documented at the top of `src/app/globals.css`. Build pages from the primitives in `src/components/ui/` (`Section`, `SectionHeader`, `Container`, `Heading`/`Accent`, `Button`/`buttonVariants`, `TextLink`, `Badge`) rather than one-off spacing and colours.
- Controls (buttons, tabs, badges, inputs) are pill-shaped (`rounded-full`). Product and editorial imagery is square-cornered.
- New custom `text-*` or `max-w-*` theme tokens must also be registered in `extendTailwindMerge` in `src/lib/utils.ts`, or `cn()` will drop them.
- If a CSS change doesn't show up in `next build` output, delete `.next`. Turbopack has served a stale `globals.css` here before.
