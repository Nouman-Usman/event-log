"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Re-renders the dashboard when a reply is added, changed or removed.
 * Supabase Realtime pushes the change (RLS applies, so a host only hears about their own events); the page then
 * re-fetches itself. A 30s poll always runs as well: a channel can report SUBSCRIBED yet deliver nothing (expired
 * session, RLS mismatch), and stale attendance numbers are worse than one extra query every 30 seconds.
 */
export function LiveUpdates({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [live, setLive] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => router.refresh(), 300); };

    let cleanup = () => {};
    try {
      const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
      const channel = supabase
        .channel(`rsvps-${eventId}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "event_rsvps", filter: `event_id=eq.${eventId}` }, refresh)
        .subscribe((status) => setLive(status === "SUBSCRIBED"));
      cleanup = () => { supabase.removeChannel(channel); };
    } catch { /* no usable Supabase client: polling below covers it */ }

    const poll = setInterval(() => router.refresh(), 30_000);
    const onVisible = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", onVisible);

    return () => { clearTimeout(timer); clearInterval(poll); document.removeEventListener("visibilitychange", onVisible); cleanup(); };
  }, [eventId, router]);

  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted" role="status">
      <span aria-hidden className={`size-2 rounded-full ${live ? "bg-mint" : "bg-marigold"}`} />
      {live ? "Live" : "Updates every 30 seconds"}
    </span>
  );
}
