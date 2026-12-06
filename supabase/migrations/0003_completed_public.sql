-- Completed events stay viewable so the microsite can show its "event has ended" state.
drop policy "anyone reads published events" on events;
create policy "anyone reads live events" on events for select to anon, authenticated
  using (status in ('published', 'completed'));
drop policy "anyone reads published schedule" on event_schedules;
create policy "anyone reads live schedule" on event_schedules for select to anon, authenticated
  using (exists (select 1 from events e where e.id = event_id and e.status in ('published', 'completed')));
