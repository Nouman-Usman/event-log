"use client";

import { startTransition, useActionState, useState } from "react";
import { submitRsvp } from "@/app/actions/rsvp";
import { DIETARY, type Attendance } from "@/lib/rsvp";

export type RsvpInitial = {
  token: string; full_name: string; email: string; phone: string; attendance: Attendance; party_size: number;
  guests: string[]; dietary: string[]; dietary_other: string; notes: string;
};

const field = "w-full rounded-sm border border-site-fg/25 bg-site-surface px-3 py-2.5 text-base text-site-fg";
const label = "grid gap-1.5 text-sm font-medium";

const CONFIRM: Record<Attendance, (n: string, p: number) => string> = {
  yes: (n, p) => `You're on the list, ${n.split(" ")[0]}${p > 1 ? `, for ${p} people` : ""}. We can't wait to see you.`,
  maybe: (n) => `Thanks, ${n.split(" ")[0]}. We've marked you as a maybe. Come back and update your reply once you know.`,
  no: (n) => `Thanks for letting us know, ${n.split(" ")[0]}. We'll miss you.`,
};

export function RsvpForm({ slug, maxParty, initial }: { slug: string; maxParty: number; initial?: RsvpInitial }) {
  const [state, run, pending] = useActionState(submitRsvp.bind(null, slug), undefined);
  const [attendance, setAttendance] = useState<Attendance | "">(initial?.attendance ?? "");
  const [party, setParty] = useState(initial?.party_size || 1);
  const [dietary, setDietary] = useState<string[]>(initial?.dietary ?? []);
  const [editing, setEditing] = useState(false);

  if (state?.done && !editing) {
    const d = state.done;
    return (
      <div role="status" className="rounded-sm border border-site-accent/40 bg-site-surface p-6">
        <p className="text-xl font-semibold">{CONFIRM[d.attendance](d.name, d.party_size)}</p>
        {d.editPath && (
          <p className="mt-4 text-sm text-site-muted">
            Need to change something? Keep this link: <a href={d.editPath} className="break-all underline">{d.editPath}</a>
          </p>
        )}
        <button type="button" onClick={() => setEditing(true)} className="mt-4 text-sm font-semibold underline">Change my reply</button>
      </div>
    );
  }

  const attending = attendance === "yes" || attendance === "maybe";
  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setEditing(false);
        startTransition(() => run(data));
      }}
    >
      {initial && <p className="rounded-sm bg-site-accent/10 px-3 py-2 text-sm">You've already replied. Update your answer below.</p>}
      {state?.error && <p role="alert" className="rounded-sm bg-red-500/10 px-3 py-2 text-sm font-medium text-red-600">{state.error}</p>}

      {initial && <input type="hidden" name="token" value={initial.token} />}
      {/* Honeypot: hidden from people, irresistible to form-filling bots. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Your name<input name="full_name" required maxLength={120} autoComplete="name" defaultValue={initial?.full_name} className={field} /></label>
        <label className={label}>Email
          <input name="email" type="email" required autoComplete="email" defaultValue={initial?.email} readOnly={!!initial} className={`${field} ${initial ? "opacity-70" : ""}`} />
        </label>
        <label className={`${label} sm:col-span-2`}>Phone (optional)<input name="phone" type="tel" maxLength={30} autoComplete="tel" defaultValue={initial?.phone} className={field} /></label>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Can you come?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {([["yes", "Yes, I'll be there"], ["maybe", "Maybe"], ["no", "Sorry, I can't"]] as const).map(([v, text]) => (
            <label key={v} className={`cursor-pointer rounded-sm border px-4 py-3 text-center font-medium ${attendance === v ? "border-site-accent bg-site-accent text-site-on-accent" : "border-site-fg/25 bg-site-surface"}`}>
              <input type="radio" name="attendance" value={v} required checked={attendance === v} onChange={() => setAttendance(v)} className="sr-only" />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      {attending && (
        <>
          <label className={label}>How many people in total, including you?
            <select name="party_size" value={party} onChange={(e) => setParty(Number(e.target.value))} className={field}>
              {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>

          {party > 1 && (
            <fieldset className="grid gap-3">
              <legend className="mb-1 text-sm font-medium">Who's coming with you? (optional)</legend>
              {Array.from({ length: party - 1 }, (_, i) => (
                <input key={i} name="guest_name" maxLength={120} placeholder={`Guest ${i + 2} name`} aria-label={`Guest ${i + 2} name`} defaultValue={initial?.guests[i]} className={field} />
              ))}
            </fieldset>
          )}

          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">Dietary needs (optional)</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIETARY.map(([v, text]) => (
                <label key={v} className="flex items-center gap-2">
                  <input type="checkbox" name="dietary" value={v} checked={dietary.includes(v)}
                    onChange={(e) => setDietary(e.target.checked ? [...dietary, v] : dietary.filter((x) => x !== v))} className="size-4 accent-[var(--site-accent)]" />
                  {text}
                </label>
              ))}
            </div>
            {dietary.includes("other") && (
              <input name="dietary_other" maxLength={300} placeholder="Tell us more" aria-label="Other dietary requirements" defaultValue={initial?.dietary_other} className={field} />
            )}
          </fieldset>
        </>
      )}

      <label className={label}>Anything else we should know? (optional)
        <textarea name="notes" rows={3} maxLength={1000} defaultValue={initial?.notes} className={field} />
      </label>

      <button type="submit" disabled={pending} className="rounded-sm bg-site-accent px-8 py-3 font-semibold text-site-on-accent disabled:opacity-60 sm:justify-self-start">
        {pending ? "Sending…" : initial ? "Update my reply" : "Send my reply"}
      </button>
    </form>
  );
}
