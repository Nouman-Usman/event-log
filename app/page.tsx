import Link from "next/link";
import { HeroCard } from "./hero-card";

const schedule = [
  ["4:00 PM", "Guest arrival", "Welcome drinks in the garden."],
  ["5:00 PM", "Ceremony", "Please be seated by 4:55."],
  ["6:00 PM", "Photographs", "Family and group photos."],
  ["7:00 PM", "Dinner", "Vegetarian and vegan options on every table."],
  ["8:00 PM", "Celebration", "Music and dancing until late."],
];

const dashboard = [
  ["Invited", 150],
  ["Attending", 94],
  ["Maybe", 4],
  ["Declined", 22],
  ["Awaiting", 30],
] as const;

const diet = [["Vegetarian", 15], ["Vegan", 8], ["Gluten-free", 5], ["Nut allergy", 3]] as const;
const guests = [["Ahmed", "Attending", 2], ["Sara", "Declined", 0], ["Usman", "Maybe", 1], ["Ayesha", "Attending", 3]] as const;

const occasions = [
  ["Weddings", "Schedule, venue and dress code in one place, so nobody asks the couple."],
  ["Birthdays", "A page that feels like the party, with a count of who's coming."],
  ["Milestone parties", "Retirements, graduations, anniversaries. One link covers the whole guest list."],
  ["Corporate gatherings", "Headcounts and dietary needs for the caterer, exported as a CSV."],
  ["Community meetups", "Set a limit on party size and close replies when you're full."],
];

const steps = [
  ["Create the event", "Add the date, venue, schedule and a cover photo. Pick a theme and set an RSVP deadline."],
  ["Share one link", "Send it on WhatsApp or email, copy it, or print the QR code on a card."],
  ["Watch the replies come in", "Your dashboard updates as guests answer. Export the list when you're ready to plan."],
];

const btn = "inline-flex items-center justify-center rounded-sm px-6 py-3 font-semibold transition-colors";

export default function Home() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <span aria-hidden className="grid size-7 place-items-center rounded-[3px] border-2 border-dashed border-stamp text-sm text-stamp">R</span>
          Replycard
        </Link>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm font-medium">
          <a href="#how" className="hidden hover:underline sm:inline">How it works</a>
          <a href="#hosts" className="hidden hover:underline sm:inline">For hosts</a>
          <Link href="/login" className="hover:underline">Log in</Link>
          <Link href="/signup" className={`${btn} bg-ink !py-2 !px-4 text-white hover:bg-ink/85`}>Create an event</Link>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="liner">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
            <div className="text-white">
              <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">
                Send one link. Get every answer.
              </h1>
              <p className="mt-6 max-w-xl font-serif text-xl leading-relaxed text-white/80">
                Replycard gives each event its own invitation page with the countdown, schedule and venue, then
                collects RSVPs in one place you can watch fill up. Guests never need an account.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/signup" className={`${btn} bg-marigold text-ink hover:bg-white`}>Create your event</Link>
                <a href="#guests" className={`${btn} border border-white/40 text-white hover:border-white`}>See what guests get</a>
              </div>
            </div>
            <HeroCard />
          </div>
        </section>

        {/* Guests */}
        <section id="guests" className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 py-24 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">An invitation guests actually open.</h2>
            <ul className="mt-8 grid gap-5 font-serif text-lg leading-relaxed">
              <li><strong className="font-sans font-semibold">A countdown in the event's own timezone.</strong> It switches to a welcome message on the day.</li>
              <li><strong className="font-sans font-semibold">The day, hour by hour.</strong> You add, reorder and edit the schedule; guests see it in order.</li>
              <li><strong className="font-sans font-semibold">Directions, parking and access.</strong> One tap opens the route in Google Maps.</li>
              <li><strong className="font-sans font-semibold">A reply that takes a minute.</strong> Party size, names, dietary needs. Guests can change their answer later.</li>
            </ul>
          </div>
          <div className="mx-auto w-full max-w-sm rounded-[2.5rem] border-[10px] border-ink bg-white p-5 shadow-xl">
            <p className="text-center text-xs text-muted">Sample schedule</p>
            <ol className="mt-3 grid gap-4">
              {schedule.map(([time, title, note]) => (
                <li key={time} className="grid grid-cols-[4.5rem_1fr] gap-3 border-l-2 border-stamp pl-3">
                  <span className="text-sm font-semibold tabular-nums text-stamp">{time}</span>
                  <span>
                    <span className="block font-semibold leading-tight">{title}</span>
                    <span className="block text-sm text-muted">{note}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-6 grid gap-2">
              <span className="rounded-sm border border-ink/25 py-2.5 text-center text-sm font-medium">Get directions</span>
              <span className="rounded-sm bg-ink py-2.5 text-center text-sm font-semibold text-white">RSVP</span>
            </div>
          </div>
        </section>

        {/* Hosts */}
        <section id="hosts" className="liner text-white">
          <div className="mx-auto w-full max-w-6xl px-6 py-24">
            <h2 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Always know who's coming, and what they'll eat.
            </h2>
            <p className="mt-4 text-sm text-white/70">Sample data</p>
            <div className="mt-4 rounded-sm bg-paper p-5 text-ink sm:p-8">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {dashboard.map(([k, n]) => (
                  <div key={k} className="flex flex-col-reverse border-t-2 border-ink pt-2">
                    <dt className="text-sm text-muted">{k}</dt>
                    <dd className="text-4xl font-bold tabular-nums">{n}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-10 grid gap-10 lg:grid-cols-2">
                <table className="w-full text-left text-sm">
                  <caption className="mb-2 text-left font-semibold">Guest list</caption>
                  <thead className="text-muted">
                    <tr><th className="py-1 font-medium">Guest</th><th className="font-medium">Answer</th><th className="text-right font-medium">Party</th></tr>
                  </thead>
                  <tbody>
                    {guests.map(([name, status, n]) => (
                      <tr key={name} className="border-t border-ink/15">
                        <td className="py-2 font-medium">{name}</td>
                        <td>{status}</td>
                        <td className="text-right tabular-nums">{n}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div>
                  <h3 className="mb-2 font-semibold">Dietary needs</h3>
                  <ul className="grid gap-3">
                    {diet.map(([k, n]) => (
                      <li key={k} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm">
                        <span>{k}</span>
                        <span className="h-2.5 rounded-full bg-ink/10"><span className="block h-full rounded-full bg-mint" style={{ width: `${(n / 15) * 100}%` }} /></span>
                        <span className="text-right font-semibold tabular-nums">{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Occasions */}
        <section className="mx-auto w-full max-w-6xl px-6 py-24">
          <h2 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Made for any gathering with a guest list.</h2>
          <ul className="mt-10">
            {occasions.map(([name, line]) => (
              <li key={name} className="grid gap-1 border-t border-ink/20 py-5 sm:grid-cols-[16rem_1fr] sm:gap-8">
                <h3 className="text-xl font-semibold">{name}</h3>
                <p className="font-serif text-lg text-muted">{line}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* How */}
        <section id="how" className="border-t border-ink/15 bg-white">
          <div className="mx-auto w-full max-w-6xl px-6 py-24">
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">From blank page to guest list</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {steps.map(([title, text], i) => (
                <li key={title}>
                  <span className="grid size-10 place-items-center rounded-full bg-stamp font-bold text-white">{i + 1}</span>
                  <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                  <p className="mt-2 font-serif text-lg text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Closing */}
        <section className="liner text-white">
          <div className="mx-auto w-full max-w-6xl px-6 py-24 text-center">
            <h2 className="text-4xl font-bold tracking-tight sm:text-6xl">Your guests are waiting for the link.</h2>
            <Link href="/signup" className={`${btn} mt-8 bg-marigold text-ink hover:bg-white`}>Create your event</Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl justify-between px-6 py-8 text-sm text-muted">
        <span>Replycard</span>
        <Link href="/login" className="hover:underline">Host log in</Link>
      </footer>
    </>
  );
}
