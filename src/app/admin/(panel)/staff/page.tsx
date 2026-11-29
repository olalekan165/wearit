import type { Metadata } from "next";

import { STAFF_COLUMNS } from "@/components/admin/staff-columns";
import { AddStaffForm, StaffRow } from "@/components/admin/staff-forms";
import { AdminPageHeader, formatDateTime, Panel } from "@/components/admin/ui";
import { Heading } from "@/components/ui/heading";
import { listStaff } from "@/db/admin";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { requireAdmin } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Staff" };
export const instant = false;

export default async function StaffPage() {
  const admin = await requireAdmin("staff:manage");
  const staff = await listStaff();
  const activeOwners = staff.filter((m) => m.role === "owner" && m.active);
  const active = staff.filter((m) => m.active).length;

  return (
    <>
      <AdminPageHeader
        title="Staff"
        description={`${active} active · ${activeOwners.length} ${activeOwners.length === 1 ? "owner" : "owners"}. Who can sign in to the admin, and what they can do.`}
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel className="min-w-0 self-start px-2 pb-2 sm:px-4">
          <div
            aria-hidden
            className={cn(
              "hidden border-b border-foreground/10 px-3 pt-5 pb-4 text-sm font-medium text-foreground/60",
              STAFF_COLUMNS,
            )}
          >
            <span>Member</span>
            <span>Role</span>
            <span>Status</span>
            <span className="sr-only">Actions</span>
          </div>
          <ul aria-label="Staff">
            {staff.map((member) => (
              <StaffRow
                key={member.id}
                isSelf={member.id === admin.id}
                lastOwner={
                  activeOwners.length <= 1 && activeOwners[0]?.id === member.id
                }
                member={{
                  id: member.id,
                  name: member.name,
                  email: member.email,
                  role: member.role,
                  active: member.active,
                  lastSeen: member.lastLoginAt
                    ? `Last in ${formatDateTime(member.lastLoginAt)}`
                    : "Hasn’t signed in yet",
                }}
              />
            ))}
          </ul>
        </Panel>
        <Panel className="flex flex-col gap-5 self-start p-5 sm:p-6 xl:sticky xl:top-10">
          <section
            aria-labelledby="add-staff-title"
            className="flex flex-col gap-5"
          >
            <Heading id="add-staff-title" as="h2" size="h6">
              Add staff member
            </Heading>
            <AddStaffForm minPasswordLength={MIN_PASSWORD_LENGTH} />
          </section>
        </Panel>
      </div>
    </>
  );
}
