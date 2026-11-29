"use client";

import { useActionState, useState } from "react";

import { KeyRound, Settings2, UserCheck, UserX } from "lucide-react";

import {
  addStaff,
  deleteStaff,
  updateStaff,
  type StaffState,
} from "@/app/admin/(panel)/staff/actions";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { inputClass } from "@/components/ui/input-styles";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

import { ConfirmDelete } from "./confirm-delete";
import { STAFF_COLUMNS } from "./staff-columns";
import { StatusBadge } from "./ui";

function OneTimePassword({ state }: { state: StaffState }) {
  if (!state.password) return null;
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-foreground/15 bg-background p-4 text-sm">
      <p>{state.message}</p>
      <code className="font-mono text-base font-medium tracking-wide select-all">
        {state.password}
      </code>
      <p className="text-foreground/60">
        Copy it now; it won&rsquo;t be shown again. Ask them to keep it safe.
      </p>
    </div>
  );
}

export function AddStaffForm({
  minPasswordLength,
}: {
  minPasswordLength: number;
}) {
  const [values, setValues] = useState({
    name: "",
    email: "",
    role: "manager",
  });
  const [state, action, pending] = useActionState<StaffState, FormData>(
    async (prev, formData) => {
      const result = await addStaff(prev, formData);
      if (result.ok) setValues({ name: "", email: "", role: "manager" });
      return result;
    },
    {},
  );
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <Field
        label="Name"
        name="name"
        value={values.name}
        error={state.fieldErrors?.name}
        onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        value={values.email}
        error={state.fieldErrors?.email}
        onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
      />
      <SelectField
        label="Role"
        name="role"
        value={values.role}
        error={state.fieldErrors?.role}
        hint="Managers run products, categories and orders. Owners also manage staff."
        onChange={(e) => setValues((v) => ({ ...v, role: e.target.value }))}
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </SelectField>
      {/* Uncontrolled, so they clear after every submit and never linger. */}
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={minPasswordLength}
        required
        error={state.fieldErrors?.password}
        hint={`At least ${minPasswordLength} characters. Share it with them privately.`}
      />
      <Field
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add staff member"}
      </Button>
      <p
        role="status"
        className={cn(
          "text-sm",
          state.error ? "font-medium text-primary" : "text-foreground/60",
        )}
      >
        {state.error ?? (state.ok ? state.message : null)}
      </p>
    </form>
  );
}

export type StaffMember = {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  /** Preformatted on the server so client and server render the same text. */
  lastSeen: string;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/**
 * One staff member: a summary row that opens into the owner's controls.
 * `lastOwner` is the only active owner, who can't be demoted or removed.
 */
export function StaffRow({
  member,
  isSelf,
  lastOwner,
}: {
  member: StaffMember;
  isSelf: boolean;
  lastOwner: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<StaffState, FormData>(
    updateStaff,
    {},
  );
  const [role, setRole] = useState<Role>(member.role);
  const panelId = `staff-${member.id}-manage`;
  const protectedOwner = isSelf || lastOwner;

  return (
    <li className="border-b border-foreground/10 last:border-b-0">
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-3 py-4",
          STAFF_COLUMNS,
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full text-sm font-medium",
              member.active
                ? "bg-foreground text-background"
                : "bg-foreground/10 text-foreground/60",
            )}
          >
            {initials(member.name)}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium">
              {member.name}
              {isSelf ? (
                <span className="font-normal text-foreground/60"> (you)</span>
              ) : null}
            </span>
            <span className="block truncate text-sm text-foreground/60">
              {member.email}
            </span>
          </span>
        </div>
        <span className="order-last col-span-2 flex flex-wrap gap-1.5 md:order-none md:col-span-1">
          <StatusBadge tone={member.role === "owner" ? "strong" : "muted"}>
            {ROLE_LABELS[member.role]}
          </StatusBadge>
        </span>
        <span className="order-last col-span-2 flex flex-col text-sm md:order-none md:col-span-1">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn(
                "size-1.5 rounded-full",
                member.active ? "bg-foreground" : "bg-foreground/25",
              )}
            />
            {member.active ? "Active" : "Deactivated"}
          </span>
          <span className="text-foreground/50">{member.lastSeen}</span>
        </span>
        <div className="flex justify-end">
          <Button
            size="sm"
            variant={open ? "selected" : "secondary"}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
          >
            <Settings2 aria-hidden />
            Manage
            <span className="sr-only"> {member.name}</span>
          </Button>
        </div>
      </div>

      {open ? (
        <div
          id={panelId}
          className="mx-3 mb-4 flex flex-col gap-4 rounded-2xl bg-surface p-4 sm:p-5"
        >
          <form action={action} className="flex flex-col gap-4">
            <input type="hidden" name="id" value={member.id} />
            {member.active && !protectedOwner ? (
              <div className="flex flex-wrap items-end gap-2">
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Role</span>
                  <select
                    name="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className={inputClass(
                      false,
                      "h-9 w-auto cursor-pointer px-4 text-sm",
                    )}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  type="submit"
                  name="intent"
                  value="role"
                  size="sm"
                  disabled={pending || role === member.role}
                >
                  Change role
                </Button>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {member.active ? (
                <Button
                  type="submit"
                  name="intent"
                  value="reset"
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                >
                  <KeyRound aria-hidden />
                  Reset password
                </Button>
              ) : null}
              {!protectedOwner || !member.active ? (
                <Button
                  type="submit"
                  name="intent"
                  value={member.active ? "deactivate" : "activate"}
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                >
                  {member.active ? (
                    <UserX aria-hidden />
                  ) : (
                    <UserCheck aria-hidden />
                  )}
                  {member.active ? "Deactivate" : "Reactivate"}
                </Button>
              ) : null}
            </div>
            {state.password ? (
              <OneTimePassword state={state} />
            ) : (
              <p
                role="status"
                className={cn(
                  "text-sm",
                  state.error
                    ? "font-medium text-primary"
                    : "text-foreground/60",
                  !(state.error ?? state.message) && "sr-only",
                )}
              >
                {state.error ?? state.message}
              </p>
            )}
          </form>
          <div className="border-t border-foreground/10 pt-4">
            <ConfirmDelete
              action={deleteStaff}
              id={member.id}
              label="Delete account"
              question={`Delete ${member.name}’s account? They’re signed out and can’t sign in again. Order history keeps their changes as “Former staff”.`}
              disabled={protectedOwner}
              disabledReason={
                isSelf
                  ? "You can’t delete your own account. Ask another owner."
                  : "This is the only active owner. Make someone else an owner first."
              }
            />
          </div>
        </div>
      ) : null}
    </li>
  );
}
