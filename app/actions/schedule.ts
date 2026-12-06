"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { eventSchedules } from "@/lib/db/schema";

// Items are shown in time order, so "reordering" an activity means changing its start time.
function parse(d: FormData) {
  const title = String(d.get("title") ?? "").trim().slice(0, 120);
  const description = String(d.get("description") ?? "").trim().slice(0, 500);
  const start_time = String(d.get("start_time") ?? "");
  return title && /^\d{2}:\d{2}$/.test(start_time) ? { title, description, start_time } : null;
}

// RLS only lets a host write schedule rows for events they own, so the event id from the client can't be abused.
export async function addScheduleItem(eventId: string, d: FormData) {
  const row = parse(d);
  if (!row) return;
  const user = await requireUser();
  await asHost(user.id, (tx) => tx.insert(eventSchedules).values({ ...row, event_id: eventId }));
  revalidatePath(`/dashboard/events/${eventId}`);
}

export async function updateScheduleItem(eventId: string, itemId: string, d: FormData) {
  const row = parse(d);
  if (!row) return;
  const user = await requireUser();
  await asHost(user.id, (tx) => tx.update(eventSchedules).set(row).where(and(eq(eventSchedules.id, itemId), eq(eventSchedules.event_id, eventId))));
  revalidatePath(`/dashboard/events/${eventId}`);
}

export async function deleteScheduleItem(eventId: string, itemId: string) {
  const user = await requireUser();
  await asHost(user.id, (tx) => tx.delete(eventSchedules).where(and(eq(eventSchedules.id, itemId), eq(eventSchedules.event_id, eventId))));
  revalidatePath(`/dashboard/events/${eventId}`);
}
