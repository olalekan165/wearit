# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Scope

Latpachams is an ecommerce storefront in early setup. The catalogue (categories, products, stock) is in PostgreSQL via Drizzle ORM. Authentication, the cart, orders, payments, wishlists, reviews, product variants and admin are deliberately not built yet. Don't add them unless asked.

## Database

- Keep the schema minimal: no variants, image tables, warehouses or stock tables until asked. Stock is one `stock_quantity` column on `products`.
- Money is integer minor units (cents) everywhere, never `numeric` or floats. `formatPrice()` expects cents.
- Stock states (in stock, low, sold out) are derived by `stockStatus()`, never stored.
- Schema changes: `npm run db:generate`, commit the SQL in `drizzle/`, then `npm run db:migrate`. Never `drizzle-kit push`, and never edit a migration that has been applied.
- Read the catalogue only through `src/db/queries.ts` (`"use cache"` + the `catalog` tag). Any future write must call `updateTag(CATALOG_TAG)`, or pages stay stale for up to an hour.
- Client components never import `@/db`. Pass them plain `Product`/`Category` props.
- Editorial copy and imagery stay in `src/content/site.ts`, not the database.
- The seed upserts by slug. Keep it safe to re-run.

## Gotchas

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
