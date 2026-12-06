export type RsvpState = "open" | "closed" | "deadline-passed" | "ended";

/** Whether replies are accepted right now. Shared by the microsite and (Phase 3) the RSVP endpoint. */
export function rsvpState(
  e: { ends_at: string | Date; rsvp_deadline: string | Date | null; rsvps_closed: boolean },
  now = Date.now(),
): RsvpState {
  if (now > new Date(e.ends_at).getTime()) return "ended";
  if (e.rsvps_closed) return "closed";
  if (e.rsvp_deadline && now > new Date(e.rsvp_deadline).getTime()) return "deadline-passed";
  return "open";
}
