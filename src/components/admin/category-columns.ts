/**
 * Columns shared by the categories list header (a server component) and each
 * row (a client component), md and up. A plain module: a constant exported
 * from a "use client" file reaches server components only as a reference.
 */
export const CATEGORY_COLUMNS =
  "md:grid md:grid-cols-[minmax(11rem,1fr)_6.5rem_minmax(0,1.5fr)_6.5rem] md:items-center md:gap-4";
