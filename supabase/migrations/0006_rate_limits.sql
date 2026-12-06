-- Fixed-window counters for public endpoints (RSVP submit). Only the server's owner connection touches this table.
create table rate_limits (
  key text not null,
  bucket timestamptz not null,
  hits int not null default 1,
  primary key (key, bucket)
);
alter table rate_limits enable row level security;   -- no policies: invisible to anon/authenticated
revoke all on rate_limits from anon, authenticated;
