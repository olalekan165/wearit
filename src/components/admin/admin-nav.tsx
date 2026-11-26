"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Users,
} from "lucide-react";

import { signOut } from "@/app/admin/actions";
import { ROLE_LABELS, type Role } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/staff", label: "Staff", icon: Users },
] as const;

const linkClass =
  "flex h-10 shrink-0 items-center gap-3 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors [&_svg]:size-4 [&_svg]:shrink-0";

export function AdminNav({
  name,
  role,
  showStaff,
}: {
  name: string;
  role: Role;
  showStaff: boolean;
}) {
  const pathname = usePathname();
  const items = ITEMS.filter(
    (item) => item.href !== "/admin/staff" || showStaff,
  );

  return (
    <div className="flex flex-col gap-3 lg:flex-1 lg:justify-between lg:gap-8">
      <nav aria-label="Admin" className="relative">
        <ul className="relative flex gap-1 overflow-x-auto px-4 py-3 lg:flex-col lg:px-4 lg:py-6">
          {items.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    linkClass,
                    active
                      ? "bg-foreground text-background"
                      : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href="/"
              target="_blank"
              className={cn(
                linkClass,
                "text-foreground/70 hover:bg-foreground/5 hover:text-foreground",
              )}
            >
              <ExternalLink aria-hidden />
              View store
              <span className="sr-only">(opens in a new tab)</span>
            </Link>
          </li>
        </ul>
      </nav>
      <div className="hidden flex-col gap-3 border-t border-foreground/10 px-6 py-6 lg:flex">
        <SignedInAs name={name} role={role} />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-foreground/10 px-4 py-3 lg:hidden">
        <SignedInAs name={name} role={role} />
      </div>
    </div>
  );
}

function SignedInAs({ name, role }: { name: string; role: Role }) {
  return (
    <>
      <p className="min-w-0 text-sm">
        <span className="block truncate font-medium">{name}</span>
        <span className="text-foreground/60">{ROLE_LABELS[role]}</span>
      </p>
      <form action={signOut}>
        <button
          type="submit"
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-foreground/10 bg-background px-4 text-sm font-medium hover:bg-foreground/5 [&_svg]:size-4"
        >
          <LogOut aria-hidden />
          Sign out
        </button>
      </form>
    </>
  );
}

export function AdminNavFallback() {
  return (
    <div aria-hidden className="flex gap-2 px-4 py-3 lg:flex-col lg:py-6">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-10 w-28 animate-pulse rounded-full bg-foreground/5 lg:w-full"
        />
      ))}
    </div>
  );
}
