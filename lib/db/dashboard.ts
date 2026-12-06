import { desc, eq, inArray } from "drizzle-orm";
import type { Tx } from "./index";
import { eventRsvps, rsvpGuests } from "./schema";

export type GuestRow = {
  id: string; full_name: string; email: string; phone: string | null;
  attendance: "yes" | "no" | "maybe"; party_size: number; guests: string[];
  dietary: string[]; dietary_other: string | null; notes: string | null;
  created_at: string; updated_at: string;
};

/** Every reply for one event, newest activity first. edit_token is deliberately left out: it's the guest's secret. */
export async function loadRsvps(tx: Tx, eventId: string): Promise<GuestRow[]> {
  const rows = await tx.select({
    id: eventRsvps.id, full_name: eventRsvps.full_name, email: eventRsvps.email, phone: eventRsvps.phone,
    attendance: eventRsvps.attendance, party_size: eventRsvps.party_size, dietary: eventRsvps.dietary,
    dietary_other: eventRsvps.dietary_other, notes: eventRsvps.notes, created_at: eventRsvps.created_at, updated_at: eventRsvps.updated_at,
  }).from(eventRsvps).where(eq(eventRsvps.event_id, eventId)).orderBy(desc(eventRsvps.updated_at));
  if (!rows.length) return [];

  const guests = await tx.select({ rsvp_id: rsvpGuests.rsvp_id, name: rsvpGuests.name }).from(rsvpGuests)
    .where(inArray(rsvpGuests.rsvp_id, rows.map((r) => r.id))).orderBy(rsvpGuests.id);
  const byRsvp = new Map<string, string[]>();
  for (const g of guests) byRsvp.set(g.rsvp_id, [...(byRsvp.get(g.rsvp_id) ?? []), g.name]);

  return rows.map((r) => ({ ...r, guests: byRsvp.get(r.id) ?? [], created_at: r.created_at.toISOString(), updated_at: r.updated_at.toISOString() }));
}
