# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Scope

WearIt is an ecommerce storefront in early setup. Authentication, a database, the cart, payments and admin are deliberately not built yet. Don't add them unless asked.

## Gotchas

- `cacheComponents` is enabled in `next.config.ts`. Any read of per-request or time-varying values (`new Date()`, cookies, headers, uncached fetches) must use `"use cache"` or sit inside `<Suspense>`, or `next build` fails at prerender. `npm run dev` often misses this, so verify with `npm run build`.
- Tailwind v4 has no `tailwind.config.js`. Theme tokens live in `src/app/globals.css` (`@theme inline`).
- `LayoutProps<"/">` / `PageProps` are global types that Next.js generates. Don't import them.

## Conventions

- Store name, description and nav links come from `siteConfig` (`src/config/site.ts`). Don't hard-code them in components.
- Use the theme tokens with opacity (`text-foreground/70`, `border-foreground/10`) rather than fixed palette colors, so dark mode keeps working without `dark:` variants.
- Components that accept `className` merge it with `cn()` from `src/lib/utils.ts`.
- Money is stored in minor units (cents). `formatPrice()` expects cents.
- Design system tokens and rules are documented at the top of `src/app/globals.css`. Build pages from the primitives in `src/components/ui/` (`Section`, `SectionHeader`, `Container`, `Heading`/`Accent`, `Button`/`buttonVariants`, `TextLink`, `Badge`) rather than one-off spacing and colours.
- Controls (buttons, tabs, badges, inputs) are pill-shaped (`rounded-full`). Product and editorial imagery is square-cornered.
- New custom `text-*` or `max-w-*` theme tokens must also be registered in `extendTailwindMerge` in `src/lib/utils.ts`, or `cn()` will drop them.
- If a CSS change doesn't show up in `next build` output, delete `.next`. Turbopack has served a stale `globals.css` here before.
