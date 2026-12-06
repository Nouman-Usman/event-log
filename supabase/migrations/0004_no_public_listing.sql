-- Anon used to be able to SELECT every published event (listing/enumeration, exposes host_id and contact info).
-- Public microsites now load one event by exact slug through this function instead.
drop policy "anyone reads live events" on events;
drop policy "anyone reads live schedule" on event_schedules;
revoke all on events, event_schedules from anon;

create function get_public_event(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(e) || jsonb_build_object('schedule', coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'description', s.description, 'start_time', s.start_time)
                     order by s.start_time, s.position)
    from public.event_schedules s where s.event_id = e.id), '[]'::jsonb))
  from (select id, slug, title, description, cover_image_url, theme, status, starts_at, ends_at, timezone,
               venue_name, venue_address, maps_url, venue_image_url, parking_info, accessibility_info,
               rsvp_deadline, rsvps_closed, max_party_size, contact_name, contact_email, contact_phone
        from public.events where slug = p_slug and status in ('published', 'completed')) e;
$$;
revoke execute on function get_public_event(text) from public;
grant execute on function get_public_event(text) to anon, authenticated;
