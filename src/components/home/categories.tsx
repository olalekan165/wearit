import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { featuredCategories } from "@/data/catalog";

export function Categories() {
  return (
    <Section id="categories" tone="muted" aria-labelledby="categories-title">
      <SectionHeader
        title={
          <Heading id="categories-title">
            Shop by <Accent>category</Accent>
          </Heading>
        }
      />
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
        {featuredCategories.map((category) => (
          <li key={category.title}>
            {/* Category pages don't exist yet; link to the product list. */}
            <Link
              href="/#new-arrivals"
              className="group relative flex aspect-[3/4] flex-col justify-between overflow-hidden bg-ink p-4 text-ink-foreground lg:p-5"
            >
              <Image
                src={category.image.src}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-black/30" />
              <span
                className={buttonVariants({
                  variant: "light",
                  size: "icon-sm",
                  className:
                    "relative self-end group-hover:bg-primary group-hover:text-white",
                })}
              >
                <ArrowUpRight aria-hidden />
              </span>
              <span className="relative flex flex-col gap-1">
                <span className="font-accent text-h3">{category.title}</span>
                <span className="text-sm text-white/80">
                  {category.count}+ products
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
