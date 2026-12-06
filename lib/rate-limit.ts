import { sql } from "drizzle-orm";
import { db } from "./db";

/**
 * Fixed-window counter in Postgres. Returns false once `key` has been hit more than `limit` times in the window.
 * ponytail: fixed windows allow up to 2x the limit across a window edge; move to a sliding window or Redis if abuse needs it.
 */
export async function allow(key: string, limit: number, windowSec: number): Promise<boolean> {
  const rows = await db.execute<{ hits: number }>(sql`
    insert into rate_limits (key, bucket)
    values (${key}, to_timestamp(floor(extract(epoch from now()) / ${windowSec}::double precision) * ${windowSec}::double precision))
    on conflict (key, bucket) do update set hits = rate_limits.hits + 1
    returning hits`);
  // Old windows are dead weight; sweep them as we go.
  void db.execute(sql`delete from rate_limits where bucket < now() - interval '1 day'`).catch(() => {});
  return rows[0].hits <= limit;
}
