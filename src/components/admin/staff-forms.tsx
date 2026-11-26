"use client";

import { useActionState, useState } from "react";

import {
  addStaff,
  updateStaff,
  type StaffState,
} from "@/app/admin/(panel)/staff/actions";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { inputClass } from "@/components/ui/input-styles";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

function OneTimePassword({ state }: { state: StaffState }) {
  if (!state.password) return null;
  return (
    <div className="flex flex-col gap-2 border border-foreground/15 bg-background p-4 text-sm">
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

export function StaffControls({
  member,
  isSelf,
}: {
  member: { id: number; name: string; role: Role; active: boolean };
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState<StaffState, FormData>(
    updateStaff,
    {},
  );
  const [role, setRole] = useState<Role>(member.role);
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={member.id} />
        {!isSelf && member.active ? (
          <>
            <label className="sr-only" htmlFor={`role-${member.id}`}>
              Role for {member.name}
            </label>
            <select
              id={`role-${member.id}`}
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className={cn(
                inputClass(false, "h-9 w-auto cursor-pointer px-4 text-sm"),
              )}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
            <Button
              type="submit"
              name="intent"
              value="role"
              size="sm"
              variant="secondary"
              disabled={pending || role === member.role}
            >
              Change role
            </Button>
          </>
        ) : null}
        {member.active ? (
          <Button
            type="submit"
            name="intent"
            value="reset"
            size="sm"
            variant="secondary"
            disabled={pending}
          >
            Reset password
          </Button>
        ) : null}
        {!isSelf ? (
          <Button
            type="submit"
            name="intent"
            value={member.active ? "deactivate" : "activate"}
            size="sm"
            variant="ghost"
            disabled={pending}
            className="underline underline-offset-4"
          >
            {member.active ? "Deactivate" : "Reactivate"}
          </Button>
        ) : null}
      </form>
      {state.password ? (
        <OneTimePassword state={state} />
      ) : (
        <p
          role="status"
          className={
            state.error ? "text-sm font-medium" : "text-sm text-foreground/60"
          }
        >
          {state.error ?? state.message}
        </p>
      )}
    </div>
  );
}
