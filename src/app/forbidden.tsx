import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";

/** Shown when a signed-in staff member's role can't use an admin page. */
export default function Forbidden() {
  return (
    <main className="grid flex-1 place-items-center px-6 py-24">
      <div className="flex max-w-sm flex-col items-center gap-3 text-center">
        <Heading as="h1" size="h4">
          You don&rsquo;t have access to this page
        </Heading>
        <p className="text-foreground/60">Ask the shop owner if you need it.</p>
        <Link
          href="/admin"
          className={buttonVariants({
            variant: "secondary",
            className: "mt-3",
          })}
        >
          Back to the dashboard
        </Link>
      </div>
    </main>
  );
}
