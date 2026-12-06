"use client";

import { startTransition, useActionState } from "react";
import { btn } from "./ui";

export type FormState = { error?: string; message?: string } | undefined;

// Submits via onSubmit so React 19 doesn't wipe the fields when the action returns an error.
export function ActionForm({
  action, submit, children, className = "grid gap-4",
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {state?.error && <p role="alert" className="rounded-sm bg-stamp/10 px-3 py-2 text-sm font-medium text-stamp">{state.error}</p>}
      {state?.message && <p role="status" className="rounded-sm bg-mint/10 px-3 py-2 text-sm font-medium text-mint">{state.message}</p>}
      {children}
      <button type="submit" disabled={pending} className={btn}>{pending ? "Working…" : submit}</button>
    </form>
  );
}
