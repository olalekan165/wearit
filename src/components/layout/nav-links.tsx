"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";

type NavItem = { label: string; href: string };

/**
 * Main nav pills. A plain path link ("/", "/products") is marked current when
 * its route is open; links with a query or hash jump within a page and are
 * never marked.
 */
export function NavLinks({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();

  return (
    <ul className="flex w-max items-center gap-1 rounded-full bg-background p-1">
      {items.map((item) => {
        const isRoute = !/[?#]/.test(item.href);
        const current =
          isRoute &&
          (item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={buttonVariants({
                variant: current ? "primary" : "ghost",
                size: "sm",
              })}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
