import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { LoginForm } from "@/components/admin/login-form";
import { buttonVariants } from "@/components/ui/button";
import { Accent, Heading } from "@/components/ui/heading";
import { siteConfig } from "@/config/site";
import { adminLoginImage } from "@/content/site";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Public sign-in page: form panel and an editorial photo panel inside a red
 * frame (the photo panel is desktop only). It deliberately doesn't read the
 * session: a stale cookie would otherwise bounce between here and /admin.
 */
export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex flex-1 bg-background sm:bg-primary sm:p-4 lg:p-5">
      <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:gap-5">
        <div className="flex min-h-[calc(100svh-2rem)] flex-col bg-background px-5 py-6 sm:px-10 sm:py-8 lg:min-h-[calc(100svh-2.5rem)]">
          <header className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="font-accent text-h4 leading-none"
              aria-label={`${siteConfig.name} store`}
            >
              {siteConfig.name}
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-accent text-lg text-primary hover:underline"
            >
              View store
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </header>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-10 py-16">
            <div className="flex flex-col gap-3 text-center">
              <Heading as="h1" size="h3">
                Good to <Accent>see you again.</Accent>
              </Heading>
              <p className="text-foreground/60">
                Sign in to manage orders, products and stock for{" "}
                {siteConfig.name}.
              </p>
            </div>
            <Suspense fallback={<LoginForm next="/admin" />}>
              <LoginWithNext searchParams={searchParams} />
            </Suspense>
          </div>

          <p className="text-center text-sm text-foreground/60">
            Forgot your password?{" "}
            <span className="font-accent text-base text-primary">
              Ask an owner to reset it.
            </span>
          </p>
        </div>

        <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-ink p-10 text-ink-foreground lg:flex xl:p-12">
          <Image
            src={adminLoginImage.src}
            alt=""
            fill
            sizes="(min-width: 1024px) 48vw, 0px"
            className="-z-10 object-cover"
          />
          {/* Darkens the top and bottom so the copy stays readable on any photo. */}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-b from-black/70 via-black/10 to-black/80"
          />
          <p className="max-w-sm text-xl leading-snug">
            {siteConfig.name} makes clothing and accessories with clean cuts and
            honest fabrics, including pieces made to measure.
          </p>
          <div className="flex flex-col gap-6">
            <p className="text-h2 leading-tight font-medium">
              Classic <Accent>looks.</Accent>
              <br />
              Modern <Accent>attitude.</Accent>
            </p>
            <p className="max-w-sm text-lg text-ink-foreground/85">
              {siteConfig.tagline}
            </p>
            <Link
              href="/products"
              className={buttonVariants({
                variant: "ghost",
                className:
                  "w-fit bg-white/15 font-accent text-lg text-ink-foreground backdrop-blur-sm hover:bg-white/25",
              })}
            >
              Explore products
              <ArrowRight aria-hidden />
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}

async function LoginWithNext({
  searchParams,
}: Pick<PageProps<"/admin/login">, "searchParams">) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : "/admin"} />;
}
