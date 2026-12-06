import { asc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { eventSchedules } from "@/lib/db/schema";
import { addScheduleItem, deleteScheduleItem, updateScheduleItem } from "@/app/actions/schedule";
import { btn, btnGhost, input } from "./ui";

const row = "grid gap-2 sm:grid-cols-[7rem_1fr_1.5fr_auto] sm:items-start";

export async function ScheduleEditor({ eventId }: { eventId: string }) {
  const user = await requireUser();
  const items = await asHost(user.id, (tx) =>
    tx.select().from(eventSchedules).where(eq(eventSchedules.event_id, eventId))
      .orderBy(asc(eventSchedules.start_time), asc(eventSchedules.position)));

  return (
    <section id="schedule" className="mt-12 border-t border-ink/15 pt-8">
      <h2 className="text-xl font-bold">Schedule</h2>
      <p className="mt-1 text-sm text-muted">Guests see these in time order. Change a start time to move an activity.</p>

      <div className="mt-5 grid gap-4">
        {items.map((it) => (
          <form key={it.id} action={updateScheduleItem.bind(null, eventId, it.id)} className={row}>
            <input name="start_time" type="time" required defaultValue={it.start_time.slice(0, 5)} aria-label="Start time" className={input} />
            <input name="title" required maxLength={120} defaultValue={it.title} aria-label="Activity" className={input} />
            <input name="description" maxLength={500} defaultValue={it.description} aria-label="Details" className={input} />
            <span className="flex gap-2">
              <button className={btnGhost}>Save</button>
              <button formAction={deleteScheduleItem.bind(null, eventId, it.id)} formNoValidate className={`${btnGhost} text-stamp`}>Delete</button>
            </span>
          </form>
        ))}

        <form action={addScheduleItem.bind(null, eventId)} className={`${row} border-t border-dashed border-ink/20 pt-4`}>
          <input name="start_time" type="time" required aria-label="New activity start time" className={input} />
          <input name="title" required maxLength={120} placeholder="Ceremony" aria-label="New activity" className={input} />
          <input name="description" maxLength={500} placeholder="Details (optional)" aria-label="New activity details" className={input} />
          <button className={btn}>Add</button>
        </form>
      </div>
    </section>
  );
}
