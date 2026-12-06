import { sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "./index";

export type PublicEvent = {
  id: string; slug: string; title: string; description: string; cover_image_url: string | null; theme: string;
  status: "published" | "completed"; starts_at: string; ends_at: string; timezone: string;
  venue_name: string; venue_address: string; maps_url: string | null; venue_image_url: string | null;
  parking_info: string; accessibility_info: string; rsvp_deadline: string | null; rsvps_closed: boolean; max_party_size: number;
  contact_name: string; contact_email: string; contact_phone: string;
  schedule: { id: string; title: string; description: string; start_time: string }[];
};

/** One live event by exact slug. The SQL function is the only public door: it never lists events or exposes host_id. */
export const getPublicEvent = cache(async (slug: string): Promise<PublicEvent | null> => {
  const rows = await db.execute<{ e: PublicEvent | null }>(sql`select get_public_event(${slug}) as e`);
  return rows[0]?.e ?? null;
});
