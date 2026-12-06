import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { fmtClock, fmtDate, fmtTime, fmtZone } from "@/lib/format";
import { getPublicEvent } from "@/lib/db/public";
import { rsvpState } from "@/lib/rsvp-status";
import { cookies } from "next/headers";
import { rsvpCookie } from "@/lib/rsvp";
import { getRsvpForEdit } from "@/lib/db/rsvp";
import { Countdown } from "./countdown";
import { RsvpForm, type RsvpInitial } from "./rsvp-form";

export async function generateMetadata({ params }: PageProps<"/e/[slug]">): Promise<Metadata> {
  const e = await getPublicEvent((await params).slug);
  if (!e) return { title: "Invitation not found" };
  return {
    title: e.title,
    description: e.description.slice(0, 160) || `You're invited: ${e.title}`,
    openGraph: { title: e.title, description: e.description.slice(0, 160), images: e.cover_image_url ? [e.cover_image_url] : undefined },
  };
}

const section = "mx-auto w-full max-w-3xl px-6 py-16 sm:py-20";
const h2 = "mb-6 font-site text-3xl font-semibold tracking-tight sm:text-4xl";

export default async function MicrositePage({ params, searchParams }: PageProps<"/e/[slug]">) {
  const e = await getPublicEvent((await params).slug);
  if (!e) notFound();

  // A guest's earlier reply is only ever loaded with its secret token (from their link or this browser's cookie).
  const qs = (await searchParams).rsvp;
  const token = (typeof qs === "string" ? qs : undefined) ?? (await cookies()).get(rsvpCookie(e.id))?.value;
  const mine = await getRsvpForEdit(e.id, token);
  const initial: RsvpInitial | undefined = mine ? {
    token: mine.edit_token, full_name: mine.full_name, email: mine.email, phone: mine.phone ?? "",
    attendance: mine.attendance, party_size: mine.party_size || 1, guests: mine.guests,
    dietary: mine.dietary, dietary_other: mine.dietary_other ?? "", notes: mine.notes ?? "",
  } : undefined;

  const tz = e.timezone;
  const state = rsvpState(e);
  const directions = e.maps_url ?? (e.venue_address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue_name} ${e.venue_address}`.trim())}` : null);
  const hasVenue = !!(e.venue_name || e.venue_address);
  const hasContact = !!(e.contact_name || e.contact_email || e.contact_phone);

  return (
    <div data-theme={e.theme} className="min-h-screen bg-site-bg text-site-fg">
      <header className="sticky top-0 z-20 border-b border-site-fg/10 bg-site-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-3">
          <span className="truncate font-site font-semibold">{e.title}</span>
          {state !== "ended" && <a href="#rsvp" className="shrink-0 rounded-sm bg-site-accent px-4 py-1.5 text-sm font-semibold text-site-on-accent">RSVP</a>}
        </div>
      </header>

      <main>
        <section className="relative isolate grid min-h-[78svh] place-items-center overflow-hidden px-6 py-20 text-center">
          {e.cover_image_url && (
            <>
              <Image src={e.cover_image_url} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-black/55" />
            </>
          )}
          <div className={`grid max-w-2xl justify-items-center gap-6 ${e.cover_image_url ? "text-white" : ""}`}>
            <p className={e.cover_image_url ? "text-white/85" : "text-site-muted"}>
              {fmtDate(e.starts_at, tz)}{e.venue_name && <> · {e.venue_name}</>}
            </p>
            <h1 className="font-site text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">{e.title}</h1>
            {e.description && <p className={`whitespace-pre-line text-lg leading-relaxed ${e.cover_image_url ? "text-white/90" : "text-site-muted"}`}>{e.description}</p>}
            <Countdown startsAt={e.starts_at} endsAt={e.ends_at} />
            {state !== "ended" && <a href="#rsvp" className="rounded-sm bg-site-accent px-8 py-3 font-semibold text-site-on-accent">Reply to this invitation</a>}
          </div>
        </section>

        <section id="details" className={section}>
          <h2 className={h2}>Details</h2>
          <dl className="grid gap-6 sm:grid-cols-2">
            <div><dt className="text-sm text-site-muted">Date</dt><dd className="mt-1 text-lg font-medium">{fmtDate(e.starts_at, tz)}</dd></div>
            <div><dt className="text-sm text-site-muted">Time</dt><dd className="mt-1 text-lg font-medium">{fmtTime(e.starts_at, tz)} to {fmtTime(e.ends_at, tz)} <span className="text-site-muted">({fmtZone(e.starts_at, tz)})</span></dd></div>
            {hasVenue && (
              <div className="sm:col-span-2"><dt className="text-sm text-site-muted">Where</dt>
                <dd className="mt-1 text-lg font-medium">{e.venue_name}<span className="block whitespace-pre-line font-normal text-site-muted">{e.venue_address}</span></dd></div>
            )}
          </dl>
        </section>

        {e.schedule.length > 0 && (
          <section id="schedule" className={`${section} border-t border-site-fg/10`}>
            <h2 className={h2}>The day</h2>
            <ol className="grid gap-6">
              {e.schedule.map((s) => (
                <li key={s.id} className="grid grid-cols-[5.5rem_1fr] gap-4 border-l-2 border-site-accent pl-4">
                  <span className="font-semibold tabular-nums text-site-accent">{fmtClock(s.start_time)}</span>
                  <span><span className="block text-lg font-semibold">{s.title}</span>{s.description && <span className="block text-site-muted">{s.description}</span>}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {hasVenue && (
          <section id="venue" className={`${section} border-t border-site-fg/10`}>
            <h2 className={h2}>Getting there</h2>
            {e.venue_image_url && <Image src={e.venue_image_url} alt={e.venue_name} width={900} height={500} className="mb-6 h-auto w-full rounded-sm object-cover" />}
            <p className="text-lg font-medium">{e.venue_name}</p>
            <p className="whitespace-pre-line text-site-muted">{e.venue_address}</p>
            {directions && <a href={directions} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block rounded-sm border border-site-fg/30 px-6 py-2.5 font-semibold hover:border-site-fg">Get directions</a>}
            {(e.parking_info || e.accessibility_info) && (
              <dl className="mt-8 grid gap-4 sm:grid-cols-2">
                {e.parking_info && <div><dt className="text-sm text-site-muted">Parking</dt><dd className="mt-1">{e.parking_info}</dd></div>}
                {e.accessibility_info && <div><dt className="text-sm text-site-muted">Accessibility</dt><dd className="mt-1">{e.accessibility_info}</dd></div>}
              </dl>
            )}
          </section>
        )}

        <section id="rsvp" className={`${section} border-t border-site-fg/10`}>
          <h2 className={h2}>Will you join us?</h2>
          {state === "open" && (
            <>
              <p className="mb-8 text-lg text-site-muted">
                {e.rsvp_deadline ? <>Please reply by {fmtDate(e.rsvp_deadline, tz)}.</> : "Please let the hosts know if you can make it."}
              </p>
              <RsvpForm slug={e.slug} maxParty={e.max_party_size} initial={initial} />
            </>
          )}
          {state === "closed" && <p className="text-lg text-site-muted">The hosts have closed replies for this event.</p>}
          {state === "deadline-passed" && <p className="text-lg text-site-muted">The reply deadline has passed. Get in touch with the hosts if your plans have changed.</p>}
          {state === "ended" && <p className="text-lg text-site-muted">This event has ended.</p>}
        </section>

        {hasContact && (
          <section id="contact" className={`${section} border-t border-site-fg/10`}>
            <h2 className={h2}>Questions?</h2>
            <p className="text-lg font-medium">{e.contact_name}</p>
            <p className="grid gap-1 text-site-muted">
              {e.contact_email && <a href={`mailto:${e.contact_email}`} className="underline">{e.contact_email}</a>}
              {e.contact_phone && <a href={`tel:${e.contact_phone.replace(/[^\d+]/g, "")}`} className="underline">{e.contact_phone}</a>}
            </p>
          </section>
        )}
      </main>

      <footer className="border-t border-site-fg/10 px-6 py-8 text-center text-sm text-site-muted">
        {e.title} · {fmtDate(e.starts_at, tz)}
        <p className="mt-1">Invitation made with Replycard</p>
      </footer>
    </div>
  );
}
