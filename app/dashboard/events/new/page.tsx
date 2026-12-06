import { EventForm } from "@/app/_components/event-form";
import { createEvent } from "@/app/actions/events";

export default function NewEventPage() {
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold tracking-tight">New event</h1>
      <EventForm action={createEvent} submit="Create event" timezones={Intl.supportedValuesOf("timeZone")} />
    </>
  );
}
