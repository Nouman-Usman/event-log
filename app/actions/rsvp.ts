"use server";

import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { allow } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { saveRsvp } from "@/lib/db/rsvp";
import { events } from "@/lib/db/schema";
import { parseRsvp, rsvpCookie, type Attendance } from "@/lib/rsvp";
import { rsvpState } from "@/lib/rsvp-status";

export type RsvpState =
  | { error?: string; done?: { name: string; attendance: Attendance; party_size: number; editPath: string } }
  | undefined;

const CLOSED_MESSAGE = {
  closed: "The hosts have closed replies for this event.",
  "deadline-passed": "The reply deadline has passed. Get in touch with the hosts if your plans have changed.",
  ended: "This event has ended.",
} as const;

async function clientKey() {
  const h = await headers();
  // Assumes a trusted proxy (Vercel) sets these; hashed so raw IPs are never stored.
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  return createHash("sha256").update(ip + process.env.DATABASE_URL).digest("hex").slice(0, 32);
}

export async function submitRsvp(slug: string, _: RsvpState, data: FormData): Promise<RsvpState> {
  // Honeypot: real guests never see this field. Pretend success so bots don't adapt.
  if (String(data.get("website") ?? "")) return { done: { name: "", attendance: "no", party_size: 0, editPath: "" } };

  if (!(await allow(`ip:${await clientKey()}`, 20, 600))) return { error: "Too many replies from your connection. Wait a few minutes and try again." };

  const [event] = await db.select().from(events).where(and(eq(events.slug, slug), eq(events.status, "published")));
  if (!event) return { error: "This invitation isn't available." };
  const state = rsvpState(event);
  if (state !== "open") return { error: CLOSED_MESSAGE[state] };

  const parsed = parseRsvp(data, event.max_party_size);
  if ("error" in parsed) return parsed;
  const { data: input } = parsed;

  if (!(await allow(`em:${event.id}:${input.email}`, 6, 600))) return { error: "Too many attempts for this email. Wait a few minutes and try again." };

  const jar = await cookies();
  const token = String(data.get("token") ?? "") || jar.get(rsvpCookie(event.id))?.value;
  const res = await saveRsvp(event.id, input, token);
  if (!res.ok) {
    return { error: res.reason === "duplicate"
      ? "A reply for this email already exists. Use the link you were given after replying to change it, or ask the hosts."
      : "Couldn't save your reply. Please try again." };
  }

  // Remember this browser's reply so the page reopens it for editing.
  jar.set(rsvpCookie(event.id), res.token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/",
    expires: new Date(event.ends_at),
  });
  return { done: { name: input.full_name, attendance: input.attendance, party_size: input.party_size, editPath: `/e/${event.slug}?rsvp=${res.token}` } };
}
