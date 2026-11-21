import Image from "next/image";
import { Quote } from "lucide-react";

import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { testimonials } from "@/data/catalog";

export function Testimonials() {
  return (
    <Section tone="muted" aria-labelledby="testimonials-title">
      <SectionHeader
        title={
          <Heading id="testimonials-title">
            What our <Accent>customers</Accent> say
          </Heading>
        }
      />
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((t) => (
          <li key={t.name}>
            <figure className="flex h-full flex-col gap-6 bg-background p-6 lg:p-8">
              <Quote aria-hidden className="size-8 fill-primary text-primary" />
              <blockquote className="flex-1 font-accent text-xl leading-snug">
                {t.quote}
              </blockquote>
              <figcaption className="flex items-center gap-3 border-t pt-6">
                <Image
                  src={t.image.src}
                  alt=""
                  width={48}
                  height={48}
                  className="size-12 rounded-full object-cover"
                />
                <span className="flex flex-col">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-sm text-foreground/60">
                    {t.location}
                  </span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
