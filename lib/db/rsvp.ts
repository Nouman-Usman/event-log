import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { eventRsvps, rsvpGuests } from "./schema";
import type { RsvpInput } from "../rsvp";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pgCode = (e: unknown) => (e as { cause?: { code?: string }; code?: string })?.cause?.code ?? (e as { code?: string })?.code;

/** A guest's own reply, found by its secret edit token. The token is the only way back in: guests have no accounts. */
export async function getRsvpForEdit(eventId: string, token: string | undefined) {
  if (!token || !UUID.test(token)) return null;
  const [rsvp] = await db.select().from(eventRsvps).where(and(eq(eventRsvps.event_id, eventId), eq(eventRsvps.edit_token, token)));
  if (!rsvp) return null;
  const guests = await db.select({ name: rsvpGuests.name }).from(rsvpGuests).where(eq(rsvpGuests.rsvp_id, rsvp.id)).orderBy(rsvpGuests.id);
  return { ...rsvp, guests: guests.map((g) => g.name) };
}

/**
 * Creates the reply, or updates it when `token` proves the caller owns it. One reply per email per event is enforced
 * by a database unique constraint, so two simultaneous submissions can't both insert.
 */
export async function saveRsvp(
  eventId: string, input: RsvpInput, token?: string,
): Promise<{ ok: true; token: string } | { ok: false; reason: "duplicate" | "failed" }> {
  const { guests, email, ...fields } = input;
  try {
    return await db.transaction(async (tx) => {
      const existing = token && UUID.test(token)
        ? (await tx.select({ id: eventRsvps.id, email: eventRsvps.email, edit_token: eventRsvps.edit_token }).from(eventRsvps)
            .where(and(eq(eventRsvps.event_id, eventId), eq(eventRsvps.edit_token, token))))[0]
        : undefined;

      let id: string, editToken: string;
      if (existing) {
        // Email is the reply's identity; an edit can't move it to another address.
        await tx.update(eventRsvps).set(fields).where(eq(eventRsvps.id, existing.id));
        await tx.delete(rsvpGuests).where(eq(rsvpGuests.rsvp_id, existing.id));
        id = existing.id; editToken = existing.edit_token;
      } else {
        [{ id, edit_token: editToken }] = await tx.insert(eventRsvps).values({ ...fields, email, event_id: eventId })
          .returning({ id: eventRsvps.id, edit_token: eventRsvps.edit_token });
      }
      if (guests.length) await tx.insert(rsvpGuests).values(guests.map((name) => ({ rsvp_id: id, name })));
      return { ok: true as const, token: editToken };
    });
  } catch (e) {
    return { ok: false, reason: pgCode(e) === "23505" ? "duplicate" : "failed" };
  }
}
