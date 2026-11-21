import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { heroImage } from "@/data/catalog";

export function Hero() {
  return (
    <section className="overflow-hidden bg-surface">
      <Container className="pt-8 lg:pt-12">
        <Heading as="h1" size="display" className="text-center">
          Wear your <Accent>story</Accent>
        </Heading>
      </Container>

      <div className="relative mt-8 bg-primary text-primary-foreground lg:mt-12">
        <Container className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-6 py-10 lg:py-20">
            <p className="text-h3 font-medium">
              Everyday pieces, <Accent>made to last.</Accent>
            </p>
            <p className="max-w-md text-lg text-primary-foreground/80">
              Clean cuts, honest fabrics and a few bold statements. Built for
              real wardrobes, not just one season.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/#new-arrivals"
                className={buttonVariants({ variant: "light" })}
              >
                Shop new in
                <ArrowRight aria-hidden />
              </Link>
              <Link
                href="/#categories"
                className={buttonVariants({
                  variant: "ghost",
                  className:
                    "border border-white/40 text-primary-foreground hover:bg-white/10",
                })}
              >
                Browse categories
              </Link>
            </div>
          </div>
          <div className="relative -mx-5 aspect-[4/5] md:mx-0 md:aspect-[4/3] lg:aspect-auto lg:min-h-[38rem]">
            <Image
              src={heroImage.src}
              alt={heroImage.alt}
              fill
              preload
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-top"
            />
          </div>
        </Container>
      </div>
    </section>
  );
}
