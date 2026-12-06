import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { events } from "@/lib/db/schema";
import { btn } from "@/app/_components/ui";

export default async function DashboardPage() {
  const user = await requireUser();
  // Scoped twice on purpose: explicitly here, and by RLS inside asHost.
  const rows = await asHost(user.id, (tx) =>
    tx.select({ id: events.id, title: events.title, slug: events.slug, status: events.status, starts_at: events.starts_at, timezone: events.timezone })
      .from(events).where(eq(events.host_id, user.id)).orderBy(desc(events.starts_at)));
  
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Your events</h1>
        <Link href="/dashboard/events/new" className={btn}>New event</Link>
      </div>
      {!rows.length ? (
        <p className="mt-10 font-serif text-lg text-muted">No events yet. Create one to get an invitation link you can share.</p>
      ) : (
        <ul className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
          {rows.map((e) => (
            <li key={e.id}>
              <Link href={`/dashboard/events/${e.id}`} className="flex items-center justify-between gap-4 py-4 hover:bg-white">
                <span>
                  <span className="block font-semibold">{e.title}</span>
                  <span className="block text-sm text-muted">
                    {new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: e.timezone }).format(new Date(e.starts_at))} · /e/{e.slug}
                  </span>
                </span>
                <span className="rounded-full border border-ink/25 px-3 py-0.5 text-sm capitalize">{e.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
