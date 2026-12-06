"use client";

import { useEffect, useRef } from "react";
import { ActionForm, type FormState } from "./action-form";
import { input, label } from "./ui";

type Values = Record<string, string | number | boolean | null | undefined>;
const THEMES = [["classic", "Classic"], ["garden", "Garden"], ["midnight", "Midnight"], ["sunset", "Sunset"]];

export function EventForm({
  action, submit, values = {}, timezones, slugLocked = false,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  values?: Values;
  timezones: string[];
  slugLocked?: boolean;
}) {
  const v = (k: string) => (values[k] ?? "") as string;
  const tz = useRef<HTMLSelectElement>(null);
  // New events default to the host's own timezone (can't be known during server render).
  useEffect(() => {
    if (!values.timezone && tz.current) tz.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  }, [values.timezone]);

  return (
    <ActionForm action={action} submit={submit} className="grid gap-6">
      <fieldset className="grid gap-4">
        <legend className="mb-1 text-xl font-bold">The basics</legend>
        <label className={label}>Event title<input name="title" required maxLength={120} defaultValue={v("title")} placeholder="Ayesha & Usman's wedding" className={input} /></label>
        <label className={label}>
          Link
          <span className="flex items-center gap-1 text-base font-normal">
            <span className="text-muted">/e/</span>
            <input name="slug" defaultValue={v("slug")} disabled={slugLocked} placeholder="ayesha-usman-wedding" className={input} />
          </span>
          <span className="text-xs font-normal text-muted">{slugLocked ? "The link is fixed once the event is published." : "Leave blank to use the title."}</span>
        </label>
        <label className={label}>Welcome message<textarea name="description" rows={4} maxLength={5000} defaultValue={v("description")} className={input} /></label>
        <label className={label}>Theme
          <select name="theme" defaultValue={v("theme") || "classic"} className={input}>
            {THEMES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-1 text-xl font-bold">When</legend>
        <label className={label}>Date<input name="date" type="date" required defaultValue={v("date")} className={input} /></label>
        <label className={label}>Timezone
          <select ref={tz} name="timezone" defaultValue={v("timezone") || "UTC"} className={input}>
            {timezones.map((z) => <option key={z}>{z}</option>)}
          </select>
        </label>
        <label className={label}>Starts<input name="start_time" type="time" required defaultValue={v("start_time")} className={input} /></label>
        <label className={label}>Ends<input name="end_time" type="time" required defaultValue={v("end_time")} className={input} /></label>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-xl font-bold">Where</legend>
        <label className={label}>Venue name<input name="venue_name" defaultValue={v("venue_name")} className={input} /></label>
        <label className={label}>Address<textarea name="venue_address" rows={2} defaultValue={v("venue_address")} className={input} /></label>
        <label className={label}>Google Maps directions link<input name="maps_url" type="url" defaultValue={v("maps_url")} placeholder="https://maps.google.com/…" className={input} /></label>
        <label className={label}>Parking<input name="parking_info" defaultValue={v("parking_info")} className={input} /></label>
        <label className={label}>Accessibility<input name="accessibility_info" defaultValue={v("accessibility_info")} className={input} /></label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-1 text-xl font-bold">Replies</legend>
        <label className={label}>Reply by<input name="rsvp_deadline" type="date" defaultValue={v("rsvp_deadline")} className={input} /></label>
        <label className={label}>Most guests per reply<input name="max_party_size" type="number" min={1} max={20} defaultValue={v("max_party_size") || 4} className={input} /></label>
        <label className={label}>Invitations sent (optional)
          <input name="invited_count" type="number" min={0} defaultValue={v("invited_count")} className={input} />
          <span className="text-xs font-normal text-muted">Lets the dashboard show who hasn't replied yet.</span>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
          <input name="rsvps_closed" type="checkbox" defaultChecked={values.rsvps_closed === true} className="size-4" /> Stop accepting replies
        </label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-1 text-xl font-bold">Contact for guests</legend>
        <label className={label}>Name<input name="contact_name" defaultValue={v("contact_name")} className={input} /></label>
        <label className={label}>Email<input name="contact_email" type="email" defaultValue={v("contact_email")} className={input} /></label>
        <label className={label}>Phone<input name="contact_phone" type="tel" defaultValue={v("contact_phone")} className={input} /></label>
      </fieldset>
    </ActionForm>
  );
}
