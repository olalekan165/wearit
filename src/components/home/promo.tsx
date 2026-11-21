import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { promoImage } from "@/data/catalog";

export function Promo() {
  return (
    <section
      aria-labelledby="promo-title"
      className="bg-background pb-10 lg:pb-20"
    >
      <Container>
        <div className="grid overflow-hidden bg-primary text-primary-foreground md:grid-cols-2">
          <div className="flex flex-col justify-center gap-5 p-8 lg:p-16">
            <p className="text-sm font-medium tracking-widest uppercase">
              Mid-season sale
            </p>
            <Heading id="promo-title" size="h1">
              Up to 30% off <Accent>selected</Accent> pieces
            </Heading>
            <p className="max-w-md text-primary-foreground/80">
              Jackets, knits and statement accessories, while stock lasts.
            </p>
            <Link
              href="/#new-arrivals"
              className={buttonVariants({
                variant: "light",
                className: "self-start",
              })}
            >
              Shop the sale
              <ArrowRight aria-hidden />
            </Link>
          </div>
          <div className="relative aspect-square md:aspect-auto md:min-h-[32rem]">
            <Image
              src={promoImage.src}
              alt={promoImage.alt}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
