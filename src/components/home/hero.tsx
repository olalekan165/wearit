import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import heroModel from "@/assets/hero-model.png";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { siteConfig } from "@/config/site";

/**
 * Display title on the grey surface, then a red band with copy, a cut-out
 * model and the store name set huge along the bottom. On desktop the model's
 * head rises out of the band in front of the title.
 * Layers, back to front: title, band, wordmark, model, copy.
 */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-surface"
    >
      <Container className="relative z-10 pt-8 pb-8 lg:pt-12 lg:pb-10">
        <Heading as="h1" id="hero-title" size="display" className="text-center">
          Ignite your <Accent>Look</Accent>
        </Heading>
      </Container>

      <div className="relative bg-primary">
        <div className="relative mx-auto flex max-w-site flex-col lg:block lg:h-[42rem]">
          <div className="relative z-30 flex flex-col gap-6 px-5 pt-10 text-primary-foreground md:px-8 md:pt-14 lg:absolute lg:top-24 lg:left-0 lg:max-w-md lg:px-10 lg:pt-0 xl:max-w-[36rem]">
            <Heading size="h1">
              Everyday pieces,
              <br />
              made to <Accent>last.</Accent>
            </Heading>
            <p className="max-w-sm text-lg text-primary-foreground/85">
              Clean cuts, honest fabrics and a few bold statements, built for
              real wardrobes.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link
                href="/#new-arrivals"
                className={buttonVariants({
                  variant: "light",
                  className: "text-primary hover:text-primary max-sm:px-5",
                })}
              >
                Shop new in
              </Link>
              <Link
                href="/products"
                className={buttonVariants({
                  variant: "ghost",
                  className:
                    "bg-white/15 text-primary-foreground hover:bg-white/25 max-sm:px-5",
                })}
              >
                Explore products
                <ArrowRight aria-hidden />
              </Link>
            </div>
          </div>

          {/* On desktop the image is a little taller than the band, so the head breaks its top edge without covering the title. */}
          <div className="relative mt-4 h-[28rem] md:h-[38rem] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto">
            <Image
              src={heroModel}
              alt="Model in a sheer black top with one hand in her hair"
              preload
              sizes="(min-width: 1024px) 420px, 60vw"
              className="absolute bottom-0 left-1/2 z-20 h-full w-auto max-w-none -translate-x-1/2 lg:left-[60%] lg:h-[calc(100%+2.25rem)] xl:left-1/2"
            />
          </div>
        </div>

        {/* Decorative wordmark; the name is already in the header. */}
        <p
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 translate-y-[16%] text-center text-[min(14.5vw,13rem)] leading-[0.8] font-medium tracking-tight whitespace-nowrap text-white uppercase select-none"
        >
          {siteConfig.name}
        </p>
      </div>
    </section>
  );
}
