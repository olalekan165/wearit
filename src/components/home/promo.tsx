import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { promoImage } from "@/content/site";

export function Promo() {
  return (
    <section aria-labelledby="promo-title" className="bg-background">
      <Container>
        {/* Mirrors the hero (image left, copy right) so the two don't repeat. */}
        <div className="grid bg-surface md:grid-cols-2">
          <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[32rem]">
            <Image
              src={promoImage.src}
              alt={promoImage.alt}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-between gap-10 p-6 md:p-10 lg:p-16">
            <p className="flex items-center justify-between gap-4 border-b pb-4 text-sm font-medium">
              <span>Mid-season sale</span>
              <span className="text-foreground/60">While stock lasts</span>
            </p>
            <div className="flex flex-col gap-5">
              <p
                aria-hidden
                className="text-display leading-none font-medium text-primary"
              >
                −30%
              </p>
              <Heading id="promo-title" size="h3">
                <span className="sr-only">Up to 30% off </span>
                On <Accent>selected</Accent> jackets, knits and accessories
              </Heading>
              <Link
                href="/products?sale=1"
                className={buttonVariants({
                  variant: "dark",
                  className: "mt-1 self-start",
                })}
              >
                Shop the sale
                <ArrowRight aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
