import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { asHost } from "@/lib/db";
import { loadRsvps } from "@/lib/db/dashboard";
import { events } from "@/lib/db/schema";

export async function GET(_: Request, ctx: RouteContext<"/dashboard/events/[id]/export">) {
  const { id } = await ctx.params;
  const user = await requireUser();
  const result = await asHost(user.id, async (tx) => {
    const [event] = await tx.select({ slug: events.slug }).from(events).where(and(eq(events.id, id), eq(events.host_id, user.id)));
    return event && { slug: event.slug, rows: await loadRsvps(tx, id) };
  });
  if (!result) return new Response("Not found", { status: 404 });

  const csv = toCsv([
    ["Name", "Email", "Phone", "Answer", "Party size", "Additional guests", "Dietary", "Other dietary", "Notes", "Replied", "Last updated"],
    ...result.rows.map((r) => [r.full_name, r.email, r.phone, r.attendance, r.party_size, r.guests.join("; "), r.dietary.join("; "), r.dietary_other, r.notes, r.created_at, r.updated_at]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${result.slug}-guests.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
