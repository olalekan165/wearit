import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Accent } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { shopEditorial } from "@/content/site";

/** Two large image links that close the shop page. */
export function ShopEditorial() {
  return (
    <Section tone="muted" aria-label="Featured edits">
      <ul className="grid gap-4 md:grid-cols-2 lg:gap-6">
        {shopEditorial.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="group relative flex aspect-[4/5] flex-col items-center justify-center overflow-hidden bg-ink p-5 text-ink-foreground md:aspect-square lg:p-8"
            >
              <Image
                src={item.image.src}
                alt=""
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-black/30" />
              <span className="relative text-h1 font-medium">
                {item.title} <Accent>{item.accent}</Accent>
              </span>
              <span
                className={buttonVariants({
                  variant: "light",
                  size: "icon",
                  className:
                    "absolute right-5 bottom-5 group-hover:bg-primary group-hover:text-white lg:right-8 lg:bottom-8",
                })}
              >
                <ArrowUpRight aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
