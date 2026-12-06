-- 0001's column revoke was a no-op (table-level grant wins). Hosts may read their own guests' edit_token:
-- they can already edit those RSVPs, so it grants nothing new. What matters is that anon never can.
revoke all on event_rsvps, rsvp_guests, event_schedules, profiles from anon;
grant select on event_schedules to anon;           -- public microsite, still filtered by RLS to published events
