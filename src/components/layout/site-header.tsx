import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur">
      <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3 md:h-header-lg md:flex-nowrap md:py-0">
        <Link href="/" className="font-accent text-h4">
          {siteConfig.name}
        </Link>
        {/* Wraps to its own full-width, scrollable row on small screens. */}
        <nav
          aria-label="Main"
          className="order-last -mx-1 w-[calc(100%+0.5rem)] overflow-x-auto md:order-none md:mx-0 md:w-auto"
        >
          <ul className="flex w-max items-center gap-1 rounded-full bg-background p-1">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <span
          aria-label="Cart (coming soon)"
          role="img"
          className={buttonVariants({
            variant: "ghost",
            size: "icon",
            className: "pointer-events-none text-foreground/40",
          })}
        >
          <ShoppingBag aria-hidden />
        </span>
      </Container>
    </header>
  );
}
