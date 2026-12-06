// Integration checks against the real database (needs DATABASE_URL). Creates throwaway rows and removes them.
//   npm run test:db
import assert from "node:assert/strict";
import { and, eq, sql } from "drizzle-orm";
import { asHost, db } from "../lib/db/index";
import { eventRsvps, events, rsvpGuests } from "../lib/db/schema";
import { getRsvpForEdit, saveRsvp } from "../lib/db/rsvp";
import { allow } from "../lib/rate-limit";
import { parseEvent } from "../lib/events";
import { parseRsvp } from "../lib/rsvp";

const pgCode = (e: any) => e?.cause?.code ?? e?.code;
const fd = (o: Record<string, string | string[]>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x); return f; };
const rsvp = (o: Record<string, string | string[]>) => (parseRsvp(fd(o), 4) as any).data;

const people = (await db.execute(sql`select id from profiles order by created_at limit 2`)) as unknown as { id: string }[];
assert.ok(people.length === 2, "need two host accounts to test cross-host isolation");
const [a, b] = people.map((p) => p.id);
const slug = `check-${Math.random().toString(36).slice(2, 8)}`;

try {
  // --- events: parse -> insert as host A, timezone conversion survives the round trip
  const parsed = parseEvent(fd({ title: "Check", slug, date: "2027-06-12", start_time: "16:00", end_time: "23:00", timezone: "Europe/Lisbon", rsvp_deadline: "2027-06-01", max_party_size: "5" }));
  assert.ok("row" in parsed);
  const [{ id: eid }] = await asHost(a, (tx) => tx.insert(events).values({ ...(parsed as any).row, host_id: a, status: "published" }).returning({ id: events.id }));
  const [mine] = await asHost(a, (tx) => tx.select().from(events).where(eq(events.id, eid)));
  assert.equal(mine.starts_at.toISOString(), "2027-06-12T15:00:00.000Z");

  // --- RLS: host B can't read/change/delete A's event, or insert one in A's name
  assert.equal((await asHost(b, (tx) => tx.select().from(events).where(eq(events.id, eid)))).length, 0);
  await asHost(b, (tx) => tx.update(events).set({ title: "hacked" }).where(eq(events.id, eid)));
  await asHost(b, (tx) => tx.delete(events).where(eq(events.id, eid)));
  assert.equal((await asHost(a, (tx) => tx.select().from(events).where(eq(events.id, eid))))[0].title, "Check");
  await assert.rejects(asHost(b, (tx) => tx.insert(events).values({ ...(parsed as any).row, slug: `${slug}-2`, host_id: a })));
  await assert.rejects(asHost(a, (tx) => tx.insert(events).values({ ...(parsed as any).row, host_id: a })), (e) => pgCode(e) === "23505"); // slug taken

  // --- public door: published event by exact slug, no host_id; drafts and unknown slugs invisible
  const pub = ((await db.execute(sql`select get_public_event(${slug}) as e`)) as any)[0].e;
  assert.equal(pub.title, "Check"); assert.ok(!("host_id" in pub));
  await db.update(events).set({ status: "draft" }).where(eq(events.id, eid));
  assert.equal(((await db.execute(sql`select get_public_event(${slug}) as e`)) as any)[0].e, null);

  // --- RSVPs
  const base = { full_name: "Ahmed", email: "ahmed@example.com", attendance: "yes", party_size: "3", guest_name: ["Sara", "Ali"], dietary: ["vegan", "nut-allergy"] };
  const first = await saveRsvp(eid, rsvp(base)); assert.ok(first.ok);
  const tok = (first as any).token;
  const got = await getRsvpForEdit(eid, tok);
  assert.deepEqual([got!.party_size, got!.guests.sort(), got!.dietary], [3, ["Ali", "Sara"], ["vegan", "nut-allergy"]]);

  assert.deepEqual(await saveRsvp(eid, rsvp({ ...base, email: "AHMED@example.com", full_name: "Imposter" })), { ok: false, reason: "duplicate" }); // no token, any case
  assert.equal((await getRsvpForEdit(eid, tok))!.full_name, "Ahmed");
  assert.equal(await getRsvpForEdit(eid, "00000000-0000-0000-0000-000000000000"), null);
  assert.equal(await getRsvpForEdit(eid, "not-a-uuid"), null);

  const before = (await db.select().from(eventRsvps).where(eq(eventRsvps.event_id, eid)))[0];
  assert.ok((await saveRsvp(eid, rsvp({ ...base, attendance: "no" }), tok)).ok);   // yes(3) -> no
  const row = (await db.select().from(eventRsvps).where(eq(eventRsvps.event_id, eid)))[0];
  assert.deepEqual([row.attendance, row.party_size], ["no", 0]);
  assert.equal((await db.select().from(rsvpGuests).where(eq(rsvpGuests.rsvp_id, row.id))).length, 0);
  assert.equal(row.created_at.getTime(), before.created_at.getTime());
  assert.ok(row.updated_at.getTime() > before.updated_at.getTime());

  const race = await Promise.all(Array.from({ length: 10 }, () => saveRsvp(eid, rsvp({ ...base, email: "race@example.com" }))));
  assert.equal(race.filter((r) => r.ok).length, 1, "simultaneous submissions must create one reply");

  // --- RLS on replies: host B sees/changes/deletes nothing; host A sees both
  assert.equal((await asHost(b, (tx) => tx.select().from(eventRsvps).where(eq(eventRsvps.event_id, eid)))).length, 0);
  await asHost(b, (tx) => tx.update(eventRsvps).set({ full_name: "hacked" }).where(eq(eventRsvps.event_id, eid)));
  await asHost(b, (tx) => tx.delete(eventRsvps).where(eq(eventRsvps.event_id, eid)));
  assert.equal((await asHost(a, (tx) => tx.select().from(eventRsvps).where(eq(eventRsvps.event_id, eid)))).length, 2);

  // --- rate limiter
  const k = `check:${slug}`;
  const hits = []; for (let i = 0; i < 5; i++) hits.push(await allow(k, 3, 600));
  assert.deepEqual(hits, [true, true, true, false, false]);

  console.log("db checks ok");
} finally {
  await db.delete(events).where(sql`slug like ${slug + "%"}`);
  await db.execute(sql`delete from rate_limits where key like ${"check:" + slug + "%"}`);
  process.exit(process.exitCode ?? 0);
}
