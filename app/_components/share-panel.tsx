"use client";

import { useState, useSyncExternalStore } from "react";
import { btnGhost } from "./ui";

export function SharePanel({ url, title, qr, qrName }: { url: string; title: string; qr: string; qrName: string }) {
  const [copied, setCopied] = useState(false);
  // Web Share exists only in some browsers; false during server render, then the real answer, with no hydration mismatch.
  const canShare = useSyncExternalStore(() => () => {}, () => typeof navigator.share === "function", () => false);

  const message = `You're invited to ${title}. Reply here: ${url}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked: the link is selectable below */ }
  };

  return (
    <section aria-labelledby="share" className="mt-10 grid gap-6 border-y border-ink/15 py-6 sm:grid-cols-[1fr_auto]">
      <div>
        <h2 id="share" className="text-xl font-bold">Share your invitation</h2>
        <input readOnly value={url} aria-label="Invitation link" onFocus={(e) => e.currentTarget.select()}
          className="mt-3 w-full rounded-sm border border-ink/25 bg-white px-3 py-2.5 font-mono text-sm" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={copy} className={btnGhost}>Copy link</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={btnGhost}>WhatsApp</a>
          <a href={`mailto:?subject=${encodeURIComponent(`You're invited: ${title}`)}&body=${encodeURIComponent(message)}`} className={btnGhost}>Email</a>
          {canShare && <button type="button" onClick={() => navigator.share({ title, text: `You're invited to ${title}`, url }).catch(() => {})} className={btnGhost}>Share…</button>}
          <span role="status" className="text-sm font-medium text-mint">{copied ? "Link copied" : ""}</span>
        </div>
      </div>
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL, nothing to optimise */}
        <img src={qr} alt={`QR code for ${url}`} width={144} height={144} className="mx-auto rounded-sm border border-ink/15" />
        <a href={qr} download={qrName} className="mt-2 inline-block text-sm underline">Download QR code</a>
      </div>
    </section>
  );
}
