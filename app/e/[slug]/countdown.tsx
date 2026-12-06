"use client";

import { useEffect, useState } from "react";

// Counts to the event's start instant. Because it's an absolute UTC time, the event's timezone is already
// baked in: guests anywhere see the same remaining time.
export function Countdown({ startsAt, endsAt }: { startsAt: string; endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const start = new Date(startsAt).getTime(), end = new Date(endsAt).getTime();

  if (now !== null && now >= end) return <p className="text-xl font-medium">This event has ended.</p>;
  if (now !== null && now >= start) return <p className="text-2xl font-semibold">Today's the day. See you there!</p>;

  const s = now === null ? null : Math.floor((start - now) / 1000);
  const units: [string, number | null][] = [
    ["days", s === null ? null : Math.floor(s / 86400)],
    ["hours", s === null ? null : Math.floor(s / 3600) % 24],
    ["minutes", s === null ? null : Math.floor(s / 60) % 60],
    ["seconds", s === null ? null : s % 60],
  ];
  return (
    <div role="timer" aria-label="Time until the event" className="grid grid-cols-4 gap-2 sm:gap-4">
      {units.map(([label, v]) => (
        <div key={label} className="rounded-sm bg-site-surface/90 px-1 py-3 text-center text-site-fg shadow-sm sm:px-4 sm:py-4">
          <div className="text-3xl font-semibold tabular-nums sm:text-5xl">{v === null ? "--" : String(v).padStart(2, "0")}</div>
          <div className="mt-1 text-xs text-site-muted sm:text-sm">{label}</div>
        </div>
      ))}
    </div>
  );
}
