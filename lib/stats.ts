export type RsvpForStats = { attendance: "yes" | "no" | "maybe"; party_size: number; dietary: string[]; dietary_other: string | null };

/**
 * Dashboard numbers. A reply is one invitation answered; party size only counts for people attending,
 * so a decline never adds guests. "Awaiting" needs the host's invited count; without it we say so rather than guess.
 */
export function summarize(rsvps: RsvpForStats[], invited: number | null) {
  const yes = rsvps.filter((r) => r.attendance === "yes");
  const maybe = rsvps.filter((r) => r.attendance === "maybe");
  const declined = rsvps.filter((r) => r.attendance === "no");
  const people = (xs: RsvpForStats[]) => xs.reduce((n, r) => n + r.party_size, 0);

  const dietary: Record<string, number> = {};
  for (const r of yes) for (const d of r.dietary) dietary[d] = (dietary[d] ?? 0) + 1;

  return {
    invited,
    replies: rsvps.length,
    attendingReplies: yes.length,
    confirmedGuests: people(yes),
    maybeReplies: maybe.length,
    maybeGuests: people(maybe),
    declined: declined.length,
    awaiting: invited === null ? null : Math.max(0, invited - rsvps.length),
    responseRate: invited ? Math.min(1, rsvps.length / invited) : null,
    dietary,
    dietaryOther: yes.map((r) => r.dietary_other).filter((x): x is string => !!x),
  };
}
