# Replycard

Event RSVP microsites. A host creates an event, shares one link, and watches RSVPs arrive on a live dashboard.
Guests get a themed invitation page (countdown, schedule, venue, RSVP form) and never create an account.

Next.js 16 (App Router) · TypeScript · Tailwind 4 · Supabase (Postgres, Auth, Realtime, Storage) · Drizzle ORM

## How it fits together

| Part | Where | Notes |
|---|---|---|
| Landing page | `app/page.tsx` | Marketing page with an interactive sample reply card |
| Host auth | `app/login`, `signup`, `forgot-password`, `reset-password`, `proxy.ts` | Supabase Auth; `proxy.ts` refreshes the session and gates `/dashboard` |
| Host dashboard | `app/dashboard/**` | Event CRUD, schedule, cover image, replies, dietary summary, CSV, share + QR |
| Guest microsite | `app/e/[slug]` | Public page; RSVP form submits through a server action |
| Data access | `lib/db/**` | Drizzle. `asHost()` runs queries as the signed-in host **with RLS enforced**; `db` is the owner connection (guest RSVP writes only) |
| Schema | `supabase/migrations/*.sql` | Source of truth (RLS, triggers, functions). `lib/db/schema.ts` mirrors it for typed queries |

Security model: every table has RLS. Guests can't read or write tables directly; the public page loads one event by exact slug
through the `get_public_event()` SQL function, and RSVP writes go through a server action that validates, rate-limits and
uses the owner connection. A guest edits their own reply only with a secret token.

## Local setup

```bash
npm install
cp .env.example .env.local     # fill in the four values (see the file for where to find each)
npm run db:migrate             # applies supabase/migrations/*.sql to DATABASE_URL, once each
npm run dev
```

If the database was already migrated by hand, run `npm run db:baseline` once instead: it records the existing
migration files as applied without running them.

## Checks

```bash
npm run test        # pure-logic checks: time zones, RSVP validation, stats, CSV
npm run test:db     # integration checks against DATABASE_URL: RLS between hosts, duplicate/race handling, rate limiter
npm run typecheck && npm run lint && npm run build
```

`test:db` needs two host accounts to exist (it checks that host B can't touch host A's data) and cleans up after itself.

## Deploying (Vercel + Supabase)

1. **Supabase project**: create it, then copy the URL, publishable key and the *transaction pooler* connection string
   (Connect → Transaction pooler, port 6543).
2. **Migrate**: `DATABASE_URL=<pooler string> npm run db:migrate` (or run with `--env-file`). Safe to re-run.
3. **Vercel**: import the repo and set these environment variables (Production and Preview):
   `NEXT_PUBLIC_SITE_URL` (your https origin, no trailing slash), `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`. `DATABASE_URL` is a server secret: never prefix it `NEXT_PUBLIC_`.
4. **Supabase → Authentication → URL Configuration**: set *Site URL* to your origin and add
   `https://<your-domain>/auth/callback` (plus `http://localhost:3000/auth/callback` for local work) to *Redirect URLs*.
   Keep this list to exact URLs.
5. **Supabase → Authentication → Providers → Email**: decide whether "Confirm email" is on. With it on, signup shows
   "check your email"; the confirmation mail uses Supabase's built-in sender, which is rate-limited. Configure custom SMTP
   (Resend etc.) before a real launch.
6. Deploy, then sign up, create an event, publish it, and open `/e/<slug>` in a private window.

### Before a public launch

- **Bot protection**: RSVP has a honeypot and per-IP / per-email rate limits (`rate_limits` table). Add Cloudflare Turnstile
  to the RSVP form if spam appears.
- **Rate limit source**: the limiter reads the client IP from `x-real-ip` / `x-forwarded-for`, which is only trustworthy
  behind Vercel (or another proxy that sets them).
- **Security headers**: `next.config.ts` sets nosniff, frame-deny, referrer and permissions policies. A strict
  Content-Security-Policy is not set yet (needs nonce wiring for Next's inline scripts).
- **Email**: no RSVP confirmation or host notification emails yet. Guests keep their edit link on screen only.
- **Custom domain**: add it in Vercel, then update `NEXT_PUBLIC_SITE_URL` (it is baked in at build time, so redeploy) and the Supabase redirect URLs.

## Not built (by design for the MVP)

Seating, payments, SMS, multi-host roles, guest check-in, calendar export, AI features (Gemini invitation/schedule writer).
