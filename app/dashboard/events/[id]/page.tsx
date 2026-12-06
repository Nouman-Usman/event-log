import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { CoverForm } from "@/app/_components/cover-form";
import { ScheduleEditor } from "@/app/_components/schedule-editor";
import { EventForm } from "@/app/_components/event-form";
import { btn, btnGhost } from "@/app/_components/ui";
import { deleteEvent, setStatus, updateEvent } from "@/app/actions/events";
import { formValues } from "@/lib/events";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { events } from "@/lib/db/schema";

export default async function EventPage({ params }: PageProps<"/dashboard/events/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const [event] = await asHost(user.id, (tx) =>
    tx.select().from(events).where(and(eq(events.id, id), eq(events.host_id, user.id))));
  if (!event) notFound();

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{event.title}</h1>
          <p className="mt-1 text-sm text-muted capitalize">{event.status}{event.status !== "draft" && <> · <Link href={`/e/${event.slug}`} className="underline">View invitation</Link></>}</p>
        </div>
        <div className="flex gap-2">
          {event.status === "draft" && <form action={setStatus.bind(null, id, "published")}><button className={btn}>Publish</button></form>}
          {event.status === "published" && (
            <>
              <form action={setStatus.bind(null, id, "draft")}><button className={btnGhost}>Unpublish</button></form>
              <form action={setStatus.bind(null, id, "completed")}><button className={btnGhost}>Mark completed</button></form>
            </>
          )}
          {event.status === "completed" && <form action={setStatus.bind(null, id, "published")}><button className={btnGhost}>Reopen</button></form>}
        </div>
      </div>

      <EventForm
        action={updateEvent.bind(null, id)}
        submit="Save changes"
        values={formValues(event)}
        timezones={Intl.supportedValuesOf("timeZone")}
        slugLocked={event.status !== "draft"}
      />

      <CoverForm eventId={id} current={event.cover_image_url} />
      <Suspense fallback={null}><ScheduleEditor eventId={id} /></Suspense>

      <details className="mt-12 border-t border-ink/15 pt-6">
        <summary className="cursor-pointer text-sm font-medium text-stamp">Delete this event</summary>
        <p className="mt-3 text-sm text-muted">This removes the event, its schedule and every reply. It can't be undone.</p>
        <form action={deleteEvent.bind(null, id)} className="mt-3"><button className="rounded-sm bg-stamp px-5 py-2.5 font-semibold text-white">Delete event</button></form>
      </details>
    </>
  );
}
