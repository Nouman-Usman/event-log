// Run: node lib/time.check.ts
import assert from "node:assert/strict";
import { zonedToUtc, utcToZoned, isTimeZone } from "./time.ts";

assert.equal(zonedToUtc("2027-06-12", "16:00", "Europe/Lisbon").toISOString(), "2027-06-12T15:00:00.000Z"); // summer, UTC+1
assert.equal(zonedToUtc("2027-01-15", "09:00", "America/New_York").toISOString(), "2027-01-15T14:00:00.000Z"); // winter, UTC-5
assert.equal(zonedToUtc("2027-03-14", "03:30", "America/New_York").toISOString(), "2027-03-14T07:30:00.000Z"); // just after spring-forward
assert.equal(zonedToUtc("2027-06-12", "20:00", "Asia/Karachi").toISOString(), "2027-06-12T15:00:00.000Z"); // UTC+5, no DST
for (const [d, t, tz] of [["2027-06-12", "16:00", "Europe/Lisbon"], ["2027-11-07", "01:30", "America/New_York"], ["2027-12-31", "23:59", "Pacific/Auckland"]]) {
  assert.deepEqual(utcToZoned(zonedToUtc(d, t, tz), tz), { date: d, time: t });
}
assert.ok(isTimeZone("Europe/Lisbon")); assert.ok(!isTimeZone("Mars/Olympus"));
console.log("time ok");
