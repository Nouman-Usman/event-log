import type { Event } from "./db/schema";
import { isTimeZone, utcToZoned, zonedToUtc } from "./time";

export const THEMES = ["classic", "garden", "midnight", "sunset"] as const;

/** The columns a host edits through the event form. */
export type EventFields = Pick<Event, "title" | "slug" | "description" | "theme" | "starts_at" | "ends_at" | "timezone" | "venue_name" | "venue_address" | "maps_url" | "parking_info" | "accessibility_info" | "rsvp_deadline" | "rsvps_closed" | "max_party_size" | "invited_count" | "contact_name" | "contact_email" | "contact_phone">;

const str = (d: FormData, k: string) => String(d.get(k) ?? "").trim();

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

/** Form -> events row. The DB re-checks every constraint; this just gives hosts readable errors. */
export function parseEvent(d: FormData): { error: string } | { row: EventFields } {
  const title = str(d, "title");
  const tz = str(d, "timezone");
  const date = str(d, "date"), start = str(d, "start_time"), end = str(d, "end_time");
  if (!title) return { error: "Give the event a title." };
  if (!isTimeZone(tz)) return { error: "Choose a timezone." };
  if (!date || !start || !end) return { error: "Set the date, start time and end time." };

  const slug = slugify(str(d, "slug") || title);
  if (slug.length < 3) return { error: "The link needs at least 3 letters or numbers." };

  const starts = zonedToUtc(date, start, tz);
  let ends = zonedToUtc(date, end, tz);
  if (ends <= starts) ends = new Date(ends.getTime() + 86_400_000); // ends after midnight

  const deadlineDate = str(d, "rsvp_deadline");
  const deadline = deadlineDate ? zonedToUtc(deadlineDate, "23:59", tz) : null;
  if (deadline && deadline > ends) return { error: "The RSVP deadline must be on or before the event ends." };

  const maps = str(d, "maps_url");
  if (maps && !/^https?:\/\//i.test(maps)) return { error: "The directions link must start with http:// or https://." };

  const party = Number(str(d, "max_party_size") || 4);
  if (!Number.isInteger(party) || party < 1 || party > 20) return { error: "Party size limit must be between 1 and 20." };

  const invitedRaw = str(d, "invited_count");
  const invited = invitedRaw === "" ? null : Number(invitedRaw);
  if (invited !== null && (!Number.isInteger(invited) || invited < 0 || invited > 100000)) return { error: "Invitations sent must be a whole number." };

  const theme = str(d, "theme");
  return {
    row: {
      title, slug,
      description: str(d, "description"),
      theme: (THEMES as readonly string[]).includes(theme) ? theme : "classic",
      starts_at: starts, ends_at: ends, timezone: tz,
      venue_name: str(d, "venue_name"), venue_address: str(d, "venue_address"),
      maps_url: maps || null,
      parking_info: str(d, "parking_info"), accessibility_info: str(d, "accessibility_info"),
      rsvp_deadline: deadline,
      rsvps_closed: d.get("rsvps_closed") === "on",
      max_party_size: party, invited_count: invited,
      contact_name: str(d, "contact_name"), contact_email: str(d, "contact_email"), contact_phone: str(d, "contact_phone"),
    },
  };
}

/** events row -> form default values, shown on the event's own wall clock. */
export function formValues(e: Event) {
  const s = utcToZoned(e.starts_at, e.timezone), en = utcToZoned(e.ends_at, e.timezone);
  return {
    title: e.title, slug: e.slug, description: e.description, theme: e.theme, timezone: e.timezone,
    date: s.date, start_time: s.time, end_time: en.time,
    venue_name: e.venue_name, venue_address: e.venue_address, maps_url: e.maps_url ?? "",
    parking_info: e.parking_info, accessibility_info: e.accessibility_info,
    rsvp_deadline: e.rsvp_deadline ? utcToZoned(e.rsvp_deadline, e.timezone).date : "",
    rsvps_closed: e.rsvps_closed, max_party_size: e.max_party_size, invited_count: e.invited_count ?? "",
    contact_name: e.contact_name, contact_email: e.contact_email, contact_phone: e.contact_phone,
  };
}
