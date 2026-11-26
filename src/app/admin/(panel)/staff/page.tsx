import type { Metadata } from "next";

import { AddStaffForm, StaffControls } from "@/components/admin/staff-forms";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import {
  AdminPageHeader,
  formatDateTime,
  StatusBadge,
} from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import { listStaff } from "@/db/admin";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Staff" };
export const instant = false;

export default async function StaffPage() {
  const admin = await requireAdmin("staff:manage");
  const staff = await listStaff();

  return (
    <>
      <AdminPageHeader
        title="Staff"
        description="Who can sign in to the admin, and what they can do."
      />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <ul className="border-t border-foreground/10">
          {staff.map((member) => (
            <li
              key={member.id}
              className="flex flex-col gap-4 border-b border-foreground/10 py-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {member.name}
                    {member.id === admin.id ? (
                      <span className="font-normal text-foreground/60">
                        {" "}
                        (you)
                      </span>
                    ) : null}
                  </p>
                  <p className="text-sm break-all text-foreground/60">
                    {member.email}
                  </p>
                  <p className="mt-1 text-sm text-foreground/60">
                    {member.lastLoginAt
                      ? `Last signed in ${formatDateTime(member.lastLoginAt)}`
                      : "Hasn’t signed in yet"}
                  </p>
                </div>
                <span className="flex gap-1.5">
                  <StatusBadge
                    tone={member.role === "owner" ? "strong" : "muted"}
                  >
                    {ROLE_LABELS[member.role]}
                  </StatusBadge>
                  {!member.active ? (
                    <StatusBadge tone="outline">Deactivated</StatusBadge>
                  ) : null}
                </span>
              </div>
              <StaffControls member={member} isSelf={member.id === admin.id} />
            </li>
          ))}
        </ul>
        <section
          aria-labelledby="add-staff-title"
          className="flex flex-col gap-5 self-start rounded-2xl bg-background p-6"
        >
          <Heading id="add-staff-title" as="h2" size="h5">
            Add staff member
          </Heading>
          <AddStaffForm minPasswordLength={MIN_PASSWORD_LENGTH} />
        </section>
      </div>
    </>
  );
}
