import { Suspense } from "react";
import Link from "next/link";

import { AdminNav, AdminNavFallback } from "@/components/admin/admin-nav";
import { siteConfig } from "@/config/site";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";

/**
 * Admin chrome: sidebar on desktop, top bar on mobile. The nav reads the
 * session, so it streams in behind Suspense; pages check access themselves.
 */
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="border-b border-foreground/10 bg-background lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0 print:hidden">
        <div className="flex items-center justify-between gap-4 px-4 pt-4 lg:px-6 lg:pt-8">
          <Link href="/admin" className="font-accent text-h5">
            {siteConfig.name}
          </Link>
          <span className="text-xs font-medium tracking-wide text-foreground/60 uppercase">
            Admin
          </span>
        </div>
        <Suspense fallback={<AdminNavFallback />}>
          <SessionNav />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 bg-surface px-4 py-6 md:px-8 lg:px-12 lg:py-10 print:bg-transparent">
        {children}
      </main>
    </div>
  );
}

async function SessionNav() {
  const admin = await requireAdmin();
  return (
    <AdminNav
      name={admin.name}
      role={admin.role}
      showStaff={can(admin, "staff:manage")}
    />
  );
}
