import { Plus } from "lucide-react";

import { Accent, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { faqs } from "@/data/catalog";

export function Faq() {
  return (
    <Section
      id="faq"
      aria-labelledby="faq-title"
      containerClassName="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20"
    >
      <div className="flex flex-col gap-4">
        <Heading id="faq-title">
          Questions? <Accent>We’ve got answers.</Accent>
        </Heading>
        <p className="max-w-sm text-foreground/60">
          Everything you need to know about delivery, returns and sizing.
        </p>
      </div>
      <div className="border-t">
        {faqs.map((faq) => (
          <details key={faq.question} className="group border-b">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-h5 font-medium [&::-webkit-details-marker]:hidden">
              {faq.question}
              <Plus
                aria-hidden
                className="size-5 shrink-0 transition-transform group-open:rotate-45"
              />
            </summary>
            <p className="max-w-prose pb-5 text-foreground/60">{faq.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
