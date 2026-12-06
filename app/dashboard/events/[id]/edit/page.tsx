import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { CoverForm } from "@/app/_components/cover-form";
import { ScheduleEditor } from "@/app/_components/schedule-editor";
import { EventForm } from "@/app/_components/event-form";
import { deleteEvent, updateEvent } from "@/app/actions/events";
import { formValues } from "@/lib/events";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { events } from "@/lib/db/schema";

export default async function EventPage({ params }: PageProps<"/dashboard/events/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser();
  const [event] = await asHost(user.id, (tx) =>
    tx.select().from(events).where(and(eq(events.id, id), eq(events.host_id, user.id))));
  if (!event) notFound();

  return (
    <>
      <Link href={`/dashboard/events/${id}`} className="text-sm text-muted underline">Back to replies</Link>
      <h1 className="mb-8 mt-2 text-3xl font-bold tracking-tight">Edit {event.title}</h1>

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
