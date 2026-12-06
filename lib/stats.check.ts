// Run: node lib/stats.check.ts
import assert from "node:assert/strict";
import { summarize } from "./stats.ts";

const r = (attendance: "yes" | "no" | "maybe", party_size: number, dietary: string[] = [], dietary_other: string | null = null) => ({ attendance, party_size, dietary, dietary_other });
const s = summarize([r("yes", 2, ["vegan"]), r("yes", 3, ["vegan", "other"], "no onions"), r("no", 0), r("maybe", 1, ["halal"])], 10);
assert.deepEqual([s.attendingReplies, s.confirmedGuests, s.declined, s.maybeReplies, s.maybeGuests], [2, 5, 1, 1, 1]);
assert.deepEqual([s.replies, s.awaiting, s.responseRate], [4, 6, 0.4]);
assert.deepEqual(s.dietary, { vegan: 2, other: 1 });     // maybe's halal not counted
assert.deepEqual(s.dietaryOther, ["no onions"]);
assert.equal(summarize([r("no", 0)], null).awaiting, null);           // unknown invited: don't guess
assert.equal(summarize([r("yes", 1), r("yes", 1)], 1).awaiting, 0);   // more replies than invited: never negative
assert.equal(summarize([r("yes", 1), r("yes", 1)], 1).responseRate, 1);
assert.equal(summarize([], 0).responseRate, null);
console.log("stats ok");
