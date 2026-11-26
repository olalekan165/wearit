"use client";

import { useActionState, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { signIn, type LoginState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Accent } from "@/components/ui/heading";
import { inputClass } from "@/components/ui/input-styles";

const labelClass = "font-accent text-lg font-medium";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    signIn,
    {},
  );
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Field
        label={<span className={labelClass}>Email address</span>}
        name="email"
        type="email"
        autoComplete="username"
        placeholder="you@example.com"
        required
        defaultValue={state.email}
        key={state.email ?? "email"}
      />
      <PasswordField />
      <p role="alert" className="min-h-5 text-sm font-medium text-primary">
        {state.error}
      </p>
      <Button type="submit" disabled={pending} className="w-full text-lg">
        <Accent>{pending ? "Signing in…" : "Sign in"}</Accent>
      </Button>
    </form>
  );
}

/** Password input with a show/hide toggle inside the pill. */
function PasswordField() {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={labelClass}>
        Password
      </label>
      <div className="relative">
        <input
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          required
          className={inputClass(undefined, "pr-14")}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
        >
          {visible ? (
            <EyeOff aria-hidden className="size-5" />
          ) : (
            <Eye aria-hidden className="size-5" />
          )}
        </button>
      </div>
    </div>
  );
}
