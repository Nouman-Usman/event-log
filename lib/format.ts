// All guest-facing times are shown on the event's own wall clock, whatever the viewer's timezone.
export const fmtDate = (iso: string | Date, tz: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "full", timeZone: tz }).format(new Date(iso));

export const fmtTime = (iso: string | Date, tz: string) =>
  new Intl.DateTimeFormat("en", { timeStyle: "short", timeZone: tz }).format(new Date(iso));

export const fmtZone = (iso: string | Date, tz: string) =>
  new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "short" }).formatToParts(new Date(iso)).find((p) => p.type === "timeZoneName")?.value ?? tz;

/** "16:00:00" -> "4:00 PM" */
export const fmtClock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
