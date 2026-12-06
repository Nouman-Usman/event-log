"use client";

import { useEffect, useState } from "react";

// Sample event. Replaced by real event data once events exist.
const EVENT_AT = new Date("2027-06-12T16:00:00+02:00").getTime();
const BASE = { attending: 94, maybe: 4, declined: 22, awaiting: 30 };
type Choice = "yes" | "maybe" | "no";

function useCountdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, EVENT_AT - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return left;
}

export function HeroCard() {
  const left = useCountdown();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [party, setParty] = useState(2);

  const s = left === null ? null : Math.floor(left / 1000);
  const units = [
    ["days", s === null ? null : Math.floor(s / 86400)],
    ["hours", s === null ? null : Math.floor(s / 3600) % 24],
    ["min", s === null ? null : Math.floor(s / 60) % 60],
    ["sec", s === null ? null : s % 60],
  ] as const;

  // Only the selected answer moves a number; party size only counts when attending.
  const tally = {
    attending: BASE.attending + (choice === "yes" ? party : 0),
    maybe: BASE.maybe + (choice === "maybe" ? 1 : 0),
    declined: BASE.declined + (choice === "no" ? 1 : 0),
    awaiting: BASE.awaiting - (choice ? 1 : 0),
  };

  const options: [Choice, string][] = [["yes", "Yes, we're in"], ["maybe", "Maybe"], ["no", "Can't make it"]];

  return (
    <div className="settle mx-auto w-full max-w-[26rem]">
      <div className="overflow-hidden rounded-sm bg-paper shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)]">
        <div className="px-7 pb-6 pt-8 text-center">
          <p className="font-serif text-lg italic text-muted">Together with their families</p>
          <h2 className="mt-2 text-4xl font-bold leading-[1.05] tracking-tight">Ayesha &amp; Usman</h2>
          <p className="mt-2 font-serif text-lg text-muted">are getting married · 12 June 2027, Lisbon</p>
          <div role="timer" aria-label="Time until the wedding" className="mt-6 grid grid-cols-4 gap-2">
            {units.map(([label, v]) => (
              <div key={label} className="rounded-sm border border-ink/15 py-2">
                <div className="text-2xl font-semibold tabular-nums">{v === null ? "--" : String(v).padStart(2, "0")}</div>
                <div className="text-xs text-muted">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="perforation h-3" aria-hidden />

        <div className="px-7 pb-7 pt-5">
          <p className="font-semibold">Will you join us?</p>
          <div className="mt-3 grid gap-2" role="group" aria-label="Your answer">
            {options.map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={choice === v}
                onClick={() => setChoice(choice === v ? null : v)}
                className={`rounded-sm border px-4 py-2.5 text-left font-medium transition-colors ${
                  choice === v
                    ? v === "yes" ? "border-mint bg-mint text-white" : "border-ink bg-ink text-white"
                    : "border-ink/25 hover:border-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {choice === "yes" && (
            <div className="mt-3 flex items-center justify-between text-sm">
              <span id="party-label">Guests in your party</span>
              <div className="flex items-center gap-3" role="group" aria-labelledby="party-label">
                <button type="button" aria-label="One fewer guest" onClick={() => setParty(Math.max(1, party - 1))} className="size-8 rounded-full border border-ink/25 hover:border-ink">−</button>
                <span className="w-4 text-center font-semibold tabular-nums" aria-live="polite">{party}</span>
                <button type="button" aria-label="One more guest" onClick={() => setParty(Math.min(6, party + 1))} className="size-8 rounded-full border border-ink/25 hover:border-ink">+</button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="-mt-1 ml-6 rounded-b-sm bg-marigold px-5 py-3 text-ink shadow-lg" aria-live="polite">
        <p className="text-sm font-semibold">What the hosts see, live (sample numbers)</p>
        <dl className="mt-1 grid grid-cols-4 gap-2 text-center">
          {(Object.entries(tally) as [keyof typeof tally, number][]).map(([k, n]) => (
            <div key={k} className="flex flex-col-reverse">
              <dd className="text-xl font-bold tabular-nums">{n}</dd>
              <dt className="text-xs">{k}</dt>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
