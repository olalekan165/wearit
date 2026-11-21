import Image from "next/image";

import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { testimonials } from "@/content/site";

export function Testimonials() {
  return (
    <Section
      id="testimonials"
      tone="muted"
      aria-labelledby="testimonials-title"
    >
      <SectionHeader
        title={
          <Heading id="testimonials-title">
            In their <Accent>words</Accent>
          </Heading>
        }
      />
      <ul className="grid gap-10 md:grid-cols-3 md:gap-6 lg:gap-10">
        {testimonials.map((t) => (
          <li key={t.name}>
            <figure className="flex h-full flex-col gap-8 border-t border-foreground pt-6">
              <p className="text-sm text-foreground/60">On the {t.product}</p>
              <blockquote className="flex-1 text-h5 leading-snug">
                “{t.quote}”
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <Image
                  src={t.image.src}
                  alt=""
                  width={40}
                  height={40}
                  className="size-10 rounded-full object-cover"
                />
                <span className="flex flex-col text-sm">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-foreground/60">{t.location}</span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
