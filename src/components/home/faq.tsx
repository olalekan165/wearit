import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Accent, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { faqs } from "@/content/site";

export function Faq() {
  return (
    <Section
      id="faq"
      aria-labelledby="faq-title"
      containerClassName="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20"
    >
      <div className="flex flex-col gap-4">
        <Heading id="faq-title">
          Good to <Accent>know</Accent>
        </Heading>
        <p className="max-w-sm text-foreground/60">
          Everything you need to know about delivery, returns and sizing.
        </p>
      </div>
      <Accordion>
        {faqs.map((faq) => (
          <AccordionItem key={faq.question} title={faq.question}>
            <p>{faq.answer}</p>
          </AccordionItem>
        ))}
      </Accordion>
    </Section>
  );
}
