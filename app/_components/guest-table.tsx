"use client";

import { useState } from "react";
import { ActionForm, type FormState } from "./action-form";
import { btnGhost, input, label } from "./ui";
import type { GuestRow } from "@/lib/db/dashboard";
import { DIETARY } from "@/lib/rsvp";

type Update = (rsvpId: string, prev: FormState, data: FormData) => Promise<FormState>;
type Remove = (rsvpId: string) => Promise<void>;

const ANSWER = { yes: "Attending", maybe: "Maybe", no: "Declined" } as const;
const dietLabel = Object.fromEntries(DIETARY) as Record<string, string>;

export function GuestTable({ rows, tz, update, remove }: { rows: GuestRow[]; tz: string; update: Update; remove: Remove }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | GuestRow["attendance"]>("all");
  const [open, setOpen] = useState<string | null>(null);

  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) =>
    (filter === "all" || r.attendance === filter) &&
    (!needle || r.full_name.toLowerCase().includes(needle) || r.email.toLowerCase().includes(needle) || r.guests.some((g) => g.toLowerCase().includes(needle))));
  const when = (iso: string) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: tz }).format(new Date(iso));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" aria-label="Search guests" className={`${input} max-w-xs`} />
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter by answer" className={`${input} max-w-[10rem]`}>
          <option value="all">All answers</option>
          <option value="yes">Attending</option>
          <option value="maybe">Maybe</option>
          <option value="no">Declined</option>
        </select>
        <span className="text-sm text-muted">Showing {shown.length} of {rows.length}</span>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 font-serif text-lg text-muted">No replies yet. They'll appear here the moment a guest answers.</p>
      ) : shown.length === 0 ? (
        <p className="mt-6 text-muted">No replies match.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-muted">
              <tr><th className="py-2 font-medium">Guest</th><th className="font-medium">Answer</th><th className="text-right font-medium">Party</th><th className="pl-4 font-medium">Dietary</th></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <GuestRowView key={r.id} r={r} open={open === r.id} toggle={() => setOpen(open === r.id ? null : r.id)} when={when} update={update} remove={remove} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function GuestRowView({ r, open, toggle, when, update, remove }: { r: GuestRow; open: boolean; toggle: () => void; when: (iso: string) => string; update: Update; remove: Remove }) {
  const [diet, setDiet] = useState<string[]>(r.dietary);
  return (
    <>
      <tr className="border-t border-ink/15">
        <td className="py-3">
          <button type="button" aria-expanded={open} onClick={toggle} className="text-left font-medium underline-offset-2 hover:underline">{r.full_name}</button>
          <span className="block text-muted">{r.email}</span>
        </td>
        <td>{ANSWER[r.attendance]}</td>
        <td className="text-right tabular-nums">{r.party_size}</td>
        <td className="pl-4 text-muted">{r.dietary.map((d) => dietLabel[d] ?? d).join(", ") || "None"}</td>
      </tr>
      {open && (
        <tr className="bg-white">
          <td colSpan={4} className="px-4 py-5">
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <div><dt className="text-muted">Phone</dt><dd>{r.phone || "Not given"}</dd></div>
              <div><dt className="text-muted">Replied</dt><dd>{when(r.created_at)}{r.updated_at !== r.created_at && <> · updated {when(r.updated_at)}</>}</dd></div>
              <div><dt className="text-muted">Additional guests</dt><dd>{r.guests.join(", ") || "None named"}</dd></div>
              <div><dt className="text-muted">Other dietary needs</dt><dd>{r.dietary_other || "None"}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted">Notes</dt><dd className="whitespace-pre-line">{r.notes || "None"}</dd></div>
            </dl>

            <details className="mt-5 border-t border-ink/15 pt-4">
              <summary className="cursor-pointer font-semibold">Edit this reply</summary>
              <div className="mt-4 max-w-2xl">
                <ActionForm action={update.bind(null, r.id)} submit="Save changes" className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>Name<input name="full_name" required defaultValue={r.full_name} className={input} /></label>
                  <label className={label}>Email<input name="email" type="email" required defaultValue={r.email} className={input} /></label>
                  <label className={label}>Phone<input name="phone" defaultValue={r.phone ?? ""} className={input} /></label>
                  <label className={label}>Answer
                    <select name="attendance" defaultValue={r.attendance} className={input}>
                      <option value="yes">Attending</option><option value="maybe">Maybe</option><option value="no">Declined</option>
                    </select>
                  </label>
                  <label className={label}>Party size<input name="party_size" type="number" min={1} max={20} defaultValue={r.party_size || 1} className={input} />
                    <span className="text-xs font-normal text-muted">Ignored for declined replies.</span></label>
                  <label className={label}>Additional guests (one name per line)<textarea name="guest_names" rows={2} defaultValue={r.guests.join("\n")} className={input} /></label>
                  <fieldset className="sm:col-span-2">
                    <legend className="mb-1 text-sm font-medium">Dietary needs</legend>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      {DIETARY.map(([v, text]) => (
                        <label key={v} className="flex items-center gap-2 text-sm">
                          <input type="checkbox" name="dietary" value={v} checked={diet.includes(v)} onChange={(e) => setDiet(e.target.checked ? [...diet, v] : diet.filter((x) => x !== v))} className="size-4" />{text}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className={label}>Other dietary details<input name="dietary_other" defaultValue={r.dietary_other ?? ""} className={input} /></label>
                  <label className={label}>Notes<textarea name="notes" rows={2} defaultValue={r.notes ?? ""} className={input} /></label>
                </ActionForm>
              </div>
            </details>

            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-medium text-stamp">Delete this reply</summary>
              <p className="mt-2 text-sm text-muted">This removes {r.full_name}'s reply. They can reply again from the invitation link.</p>
              <form action={remove.bind(null, r.id)} className="mt-2"><button className={`${btnGhost} !border-stamp text-stamp`}>Delete reply</button></form>
            </details>
          </td>
        </tr>
      )}
    </>
  );
}
