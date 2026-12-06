-- Hosts share one link, so the app can't know how many people were invited. The host says; "awaiting" = invited - replies.
alter table events add column invited_count int check (invited_count is null or invited_count between 0 and 100000);
