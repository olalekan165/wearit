import { Suspense } from "react";
import type { Metadata } from "next";

import { LoginForm } from "@/components/admin/login-form";
import { Heading } from "@/components/ui/heading";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Public sign-in page. It deliberately doesn't read the session: a stale
 * cookie would otherwise bounce between here and /admin.
 */
export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="grid flex-1 place-items-center bg-surface px-4 py-16">
      <div className="flex w-full max-w-sm flex-col gap-8 bg-background p-8">
        <div className="flex flex-col gap-1">
          <p className="font-accent text-h5">{siteConfig.name}</p>
          <Heading as="h1" size="h4">
            Staff sign in
          </Heading>
        </div>
        <Suspense fallback={<LoginForm next="/admin" />}>
          <LoginWithNext searchParams={searchParams} />
        </Suspense>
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
