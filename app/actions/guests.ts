"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { eventRsvps, rsvpGuests } from "@/lib/db/schema";
import { parseRsvp } from "@/lib/rsvp";
import type { FormState } from "@/app/_components/action-form";

const pgCode = (e: unknown) => (e as { cause?: { code?: string }; code?: string })?.cause?.code ?? (e as { code?: string })?.code;

// Both actions run as the host with RLS on: a reply that isn't under one of their events matches nothing.

export async function hostUpdateRsvp(eventId: string, rsvpId: string, _: FormState, data: FormData): Promise<FormState> {
  // One name per line in the host form; the shared validator expects repeated guest_name fields.
  String(data.get("guest_names") ?? "").split("\n").forEach((n) => data.append("guest_name", n));
  const parsed = parseRsvp(data, 20); // hosts aren't held to the guest-facing party limit
  if ("error" in parsed) return parsed;
  const { guests, ...fields } = parsed.data;

  const user = await requireUser();
  try {
    const found = await asHost(user.id, async (tx) => {
      const [row] = await tx.update(eventRsvps).set(fields)
        .where(and(eq(eventRsvps.id, rsvpId), eq(eventRsvps.event_id, eventId))).returning({ id: eventRsvps.id });
      if (!row) return false;
      await tx.delete(rsvpGuests).where(eq(rsvpGuests.rsvp_id, rsvpId));
      if (guests.length) await tx.insert(rsvpGuests).values(guests.map((name) => ({ rsvp_id: rsvpId, name })));
      return true;
    });
    if (!found) return { error: "Reply not found." };
  } catch (e) {
    return { error: pgCode(e) === "23505" ? "Another reply already uses that email." : "Couldn't save the changes." };
  }
  revalidatePath(`/dashboard/events/${eventId}`);
  return { message: "Saved." };
}

export async function hostDeleteRsvp(eventId: string, rsvpId: string) {
  const user = await requireUser();
  await asHost(user.id, (tx) => tx.delete(eventRsvps).where(and(eq(eventRsvps.id, rsvpId), eq(eventRsvps.event_id, eventId))));
  revalidatePath(`/dashboard/events/${eventId}`);
}
