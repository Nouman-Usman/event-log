"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { events } from "@/lib/db/schema";
import { parseEvent } from "@/lib/events";
import type { FormState } from "@/app/_components/action-form";

// Drizzle wraps driver errors; the Postgres error code is on the cause.
const pgCode = (e: unknown) => (e as { cause?: { code?: string }; code?: string })?.cause?.code ?? (e as { code?: string })?.code;
const dbError = (e: unknown) =>
  pgCode(e) === "23505" ? "That link is already taken. Try another." : "Couldn't save the event. Check the details and try again.";

export async function createEvent(_: FormState, data: FormData): Promise<FormState> {
  const parsed = parseEvent(data);
  if ("error" in parsed) return parsed;
  const user = await requireUser();
  let id: string;
  try {
    [{ id }] = await asHost(user.id, (tx) =>
      tx.insert(events).values({ ...parsed.row, host_id: user.id }).returning({ id: events.id }));
  } catch (e) {
    return { error: dbError(e) };
  }
  redirect(`/dashboard/events/${id}/edit`);
}

export async function updateEvent(id: string, _: FormState, data: FormData): Promise<FormState> {
  const parsed = parseEvent(data);
  if ("error" in parsed) return parsed;
  const user = await requireUser();
  const mine = and(eq(events.id, id), eq(events.host_id, user.id));
  try {
    const found = await asHost(user.id, async (tx) => {
      const [current] = await tx.select({ status: events.status, slug: events.slug }).from(events).where(mine);
      if (!current) return false;
      // Changing the link after sharing would break it for everyone who already has it.
      if (current.status !== "draft") parsed.row.slug = current.slug;
      await tx.update(events).set(parsed.row).where(mine);
      return true;
    });
    if (!found) return { error: "Event not found." };
  } catch (e) {
    return { error: dbError(e) };
  }
  revalidatePath(`/dashboard/events/${id}`, "layout");
  return { message: "Saved." };
}

export async function setStatus(id: string, status: "draft" | "published" | "completed") {
  const user = await requireUser();
  await asHost(user.id, (tx) => tx.update(events).set({ status }).where(and(eq(events.id, id), eq(events.host_id, user.id))));
  revalidatePath(`/dashboard/events/${id}`);
  revalidatePath("/dashboard");
}

export async function deleteEvent(id: string) {
  const user = await requireUser();
  await asHost(user.id, (tx) => tx.delete(events).where(and(eq(events.id, id), eq(events.host_id, user.id))));
  redirect("/dashboard");
}
