"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Two-step delete: the first click asks, the second submits. */
export function ConfirmDelete({
  action,
  id,
  label,
  question,
  disabled,
  disabledReason,
}: {
  action: (formData: FormData) => Promise<void>;
  id: number;
  label: string;
  question: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (disabled)
    return <p className="text-sm text-foreground/60">{disabledReason}</p>;
  return asking ? (
    <form
      action={action}
      className="flex flex-col gap-3 border border-primary/30 bg-primary/5 p-4"
    >
      <input type="hidden" name="id" value={id} />
      <p className="text-sm">{question}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm">
          Yes, delete
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setAsking(false)}>
          Keep it
        </Button>
      </div>
    </form>
  ) : (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => setAsking(true)}
      className="w-fit underline underline-offset-4"
    >
      <Trash2 aria-hidden />
      {label}
    </Button>
  );
}
