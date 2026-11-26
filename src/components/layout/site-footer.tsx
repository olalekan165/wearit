import Link from "next/link";

import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-ink-foreground">
      <Container className="flex flex-col gap-10 py-12 lg:flex-row lg:justify-between lg:gap-16 lg:py-16">
        <div className="flex flex-col gap-4 lg:gap-6">
          <Link href="/" className="w-fit font-accent text-h2">
            {siteConfig.name}
          </Link>
          <p className="max-w-sm text-lg">{siteConfig.tagline}</p>
        </div>

        <div className="flex flex-col gap-8 lg:items-end lg:justify-between">
          <nav
            aria-label="Social media"
            className="flex flex-wrap items-baseline gap-x-6 gap-y-3 lg:gap-x-8"
          >
            <p className="font-accent text-lg">Follow Us</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 lg:gap-x-8">
              {siteConfig.social.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink-foreground/60 transition-colors hover:text-ink-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <p className="font-accent">
            Copyright © {siteConfig.name}. {siteConfig.description}
          </p>
        </div>
      </Container>
    </footer>
  );
}
