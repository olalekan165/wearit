import Image from "next/image";

import { Accent, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { stats, storyImage } from "@/content/site";

export function Story() {
  return (
    <Section
      tone="ink"
      aria-labelledby="story-title"
      containerClassName="grid gap-10 lg:grid-cols-2 lg:gap-20"
    >
      <div className="relative aspect-[4/3] md:aspect-[16/9] lg:aspect-[5/4]">
        <Image
          src={storyImage.src}
          alt={storyImage.alt}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
      {/* Copy pinned to the top and stats to the bottom of the image. */}
      <div className="flex flex-col gap-10 lg:justify-between">
        <div className="flex flex-col gap-6">
          <p className="border-b border-white/15 pb-4 text-sm font-medium text-ink-foreground/60">
            Our approach
          </p>
          <Heading id="story-title">
            Rooted in craft, <Accent>dressed for now.</Accent>
          </Heading>
          <p className="max-w-lg text-lg text-ink-foreground/70">
            We started with a simple idea: fewer, better clothes. Every piece is
            cut from fabrics we would wear ourselves, finished properly and
            priced fairly, so your wardrobe works harder and lasts longer.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col-reverse justify-end gap-1"
            >
              <dt className="text-sm text-ink-foreground/60">{stat.label}</dt>
              <dd className="text-h2 font-medium">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
