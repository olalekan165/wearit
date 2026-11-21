import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";

export default function NotFound() {
  return (
    <Section className="lg:py-32">
      <Heading as="h1" size="h3">
        Page not found
      </Heading>
      <p className="mt-2 text-foreground/60">
        The page you are looking for does not exist.
      </p>
      <Link
        href="/"
        className={buttonVariants({ variant: "secondary", className: "mt-6" })}
      >
        Back to home
      </Link>
    </Section>
  );
}
