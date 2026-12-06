/** The app's public origin. Email links and share links must use this, never a host taken from a request. */
export function siteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === "production" ? undefined : "http://localhost:3000");
  if (!url) throw new Error("NEXT_PUBLIC_SITE_URL is not set");
  return url.replace(/\/$/, "");
}
