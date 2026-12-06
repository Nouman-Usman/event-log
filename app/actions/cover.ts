"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { events } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/_components/action-form";

const MAX_BYTES = 5 * 1024 * 1024;

// The browser-reported MIME type is user input; check the file's own first bytes.
function sniff(b: Uint8Array): { ext: string; type: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", type: "image/png" };
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

export async function uploadCover(id: string, _: FormState, data: FormData): Promise<FormState> {
  const file = data.get("cover");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image to upload." };
  if (file.size > MAX_BYTES) return { error: "That image is over 5 MB. Choose a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return { error: "Use a JPG, PNG or WebP image." };

  const user = await requireUser();
  const [event] = await asHost(user.id, (tx) =>
    tx.select({ cover: events.cover_image_url }).from(events).where(and(eq(events.id, id), eq(events.host_id, user.id))));
  if (!event) return { error: "Event not found." };

  const supabase = await createClient();
  const path = `${user.id}/${id}-${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await supabase.storage.from("event-covers").upload(path, bytes, { contentType: kind.type, cacheControl: "31536000" });
  if (error) return { error: "The upload failed. Try again." };

  const url = supabase.storage.from("event-covers").getPublicUrl(path).data.publicUrl;
  await asHost(user.id, (tx) => tx.update(events).set({ cover_image_url: url }).where(and(eq(events.id, id), eq(events.host_id, user.id))));

  // Tidy up the previous cover (best effort).
  const old = event.cover?.split("/event-covers/")[1];
  if (old) await supabase.storage.from("event-covers").remove([old]);

  revalidatePath(`/dashboard/events/${id}`);
  return { message: "Cover image updated." };
}
