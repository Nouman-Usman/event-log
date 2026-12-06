// Run: node lib/rsvp.check.ts
import assert from "node:assert/strict";
import { parseRsvp } from "./rsvp.ts";

const fd = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x);
  return f;
};
const ok = { full_name: "Ahmed", email: "Ahmed@Example.com", attendance: "yes", party_size: "2", guest_name: ["Sara"], dietary: ["vegan", "other"], dietary_other: "no onions" };

const a = parseRsvp(fd(ok), 4) as any;
assert.equal(a.data.email, "ahmed@example.com");                // normalised
assert.deepEqual([a.data.party_size, a.data.guests, a.data.dietary_other], [2, ["Sara"], "no onions"]);
assert.equal((parseRsvp(fd({ ...ok, party_size: "5" }), 4) as any).error, "You can reply for up to 4 people.");   // max party size
assert.ok("error" in parseRsvp(fd({ ...ok, party_size: "0" }), 4));
assert.ok("error" in parseRsvp(fd({ ...ok, party_size: "1.5" }), 4));
assert.ok("error" in parseRsvp(fd({ ...ok, guest_name: ["A", "B"] }), 4));  // more names than party
assert.ok("error" in parseRsvp(fd({ ...ok, dietary: ["pizza"] }), 4));     // not in allowed list
assert.ok("error" in parseRsvp(fd({ ...ok, email: "nope" }), 4));
assert.ok("error" in parseRsvp(fd({ ...ok, attendance: "definitely" }), 4));

const no = parseRsvp(fd({ ...ok, attendance: "no", party_size: "3" }), 4) as any;   // declined never counts as attending
assert.deepEqual([no.data.party_size, no.data.guests, no.data.dietary], [0, [], []]);
const maybe = parseRsvp(fd({ ...ok, attendance: "maybe", dietary: [] }), 4) as any;
assert.equal(maybe.data.party_size, 2);
assert.equal((parseRsvp(fd({ ...ok, dietary: ["vegan"], dietary_other: "ignored" }), 4) as any).data.dietary_other, null);  // text only kept with "other"
console.log("rsvp parse ok");
