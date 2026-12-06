import { and, eq } from "drizzle-orm";
import QRCode from "qrcode";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuestTable } from "@/app/_components/guest-table";
import { SharePanel } from "@/app/_components/share-panel";
import { LiveUpdates } from "@/app/_components/live-updates";
import { btn, btnGhost } from "@/app/_components/ui";
import { hostDeleteRsvp, hostUpdateRsvp } from "@/app/actions/guests";
import { setStatus } from "@/app/actions/events";
import { requireUser } from "@/lib/auth";
import { asHost } from "@/lib/db";
import { loadRsvps } from "@/lib/db/dashboard";
import { events } from "@/lib/db/schema";
import { DIETARY } from "@/lib/rsvp";
import { siteUrl } from "@/lib/site";
import { summarize } from "@/lib/stats";

const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n * 100)}%`);

export default async function EventDashboard({ params }: PageProps<"/dashboard/events/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const data = await asHost(user.id, async (tx) => {
    const [event] = await tx.select().from(events).where(and(eq(events.id, id), eq(events.host_id, user.id)));
    return event && { event, rows: await loadRsvps(tx, id) };
  });
  if (!data) notFound();
  const { event, rows } = data;
  const s = summarize(rows, event.invited_count);

  const shareUrl = `${siteUrl()}/e/${event.slug}`;
  const qr = event.status === "draft" ? null : await QRCode.toDataURL(shareUrl, { width: 640, margin: 2, errorCorrectionLevel: "M" });

  const tiles: [string, string | number, string?][] = [
    ["Invitations", s.invited ?? "–", s.invited === null ? "Set this in Edit event" : undefined],
    ["Replies", s.replies, `${pct(s.responseRate)} response rate`],
    ["Awaiting reply", s.awaiting ?? "–"],
    ["Attending", s.attendingReplies, "replies"],
    ["Confirmed guests", s.confirmedGuests, "people, counting party size"],
    ["Maybe", s.maybeReplies, `up to ${s.maybeGuests} ${s.maybeGuests === 1 ? "person" : "people"}`],
    ["Declined", s.declined],
  ];
  const diet = DIETARY.map(([k, label]) => [label, s.dietary[k] ?? 0] as const).filter(([, n]) => n > 0);
  const maxDiet = Math.max(1, ...diet.map(([, n]) => n));

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{event.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
            <span className="capitalize">{event.status}</span>
            {event.status !== "draft" && <Link href={`/e/${event.slug}`} className="underline">View invitation</Link>}
            <LiveUpdates eventId={event.id} />
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {event.status === "draft" && <form action={setStatus.bind(null, id, "published")}><button className={btn}>Publish</button></form>}
          {event.status === "published" && (
            <>
              <form action={setStatus.bind(null, id, "draft")}><button className={btnGhost}>Unpublish</button></form>
              <form action={setStatus.bind(null, id, "completed")}><button className={btnGhost}>Mark completed</button></form>
            </>
          )}
          {event.status === "completed" && <form action={setStatus.bind(null, id, "published")}><button className={btnGhost}>Reopen</button></form>}
          <Link href={`/dashboard/events/${id}/edit`} className={btnGhost}>Edit event</Link>
        </div>
      </div>

      {qr ? (
        <SharePanel url={shareUrl} title={event.title} qr={qr} qrName={`${event.slug}-qr.png`} />
      ) : (
        <p className="mt-8 rounded-sm bg-marigold/25 px-4 py-3 text-sm font-medium">Publish this event to get its invitation link and QR code.</p>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {tiles.map(([k, n, note]) => (
          <div key={k} className="flex flex-col-reverse border-t-2 border-ink pt-2">
            <dt className="text-sm text-muted">{k}{note && <span className="block text-xs">{note}</span>}</dt>
            <dd className="text-4xl font-bold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-12" aria-labelledby="diet">
        <h2 id="diet" className="text-xl font-bold">Dietary needs</h2>
        <p className="mt-1 text-sm text-muted">Counted once per attending reply. A party's needs are listed together, so ask for details if the catering depends on it.</p>
        {diet.length === 0 && s.dietaryOther.length === 0 ? (
          <p className="mt-3 text-muted">No dietary needs reported yet.</p>
        ) : (
          <>
            <ul className="mt-4 grid max-w-xl gap-3">
              {diet.map(([label, n]) => (
                <li key={label} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm">
                  <span>{label}</span>
                  <span className="h-2.5 rounded-full bg-ink/10"><span className="block h-full rounded-full bg-mint" style={{ width: `${(n / maxDiet) * 100}%` }} /></span>
                  <span className="text-right font-semibold tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
            {s.dietaryOther.length > 0 && (
              <p className="mt-4 text-sm"><span className="font-medium">Other requirements: </span>{s.dietaryOther.join("; ")}</p>
            )}
          </>
        )}
      </section>

      <section className="mt-12" aria-labelledby="guests">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="guests" className="text-xl font-bold">Replies</h2>
          {rows.length > 0 && <a href={`/dashboard/events/${id}/export`} className={btnGhost}>Export CSV</a>}
        </div>
        <GuestTable rows={rows} tz={event.timezone} update={hostUpdateRsvp.bind(null, id)} remove={hostDeleteRsvp.bind(null, id)} />
      </section>
    </>
  );
}
