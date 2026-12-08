-- Rift Suspects: automatic cleanup of inactive rooms (REGLES.md §8).
--
-- A room is inactive when nothing happened for more than 24 h: no change to
-- the room row (phase, round, settings, host…) and no player joining. Rooms
-- are deleted every hour by pg_cron; the delete cascades to players, rounds
-- and every round table.

alter table public.rooms
  add column last_activity_at timestamptz not null default now();
create index rooms_last_activity_at_idx on public.rooms (last_activity_at);

-- Every update of a room is activity. An update that sets last_activity_at
-- itself keeps the given value (used by tests and maintenance).
create function public.touch_room_activity()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.last_activity_at is not distinct from old.last_activity_at then
    new.last_activity_at := now();
  end if;
  return new;
end;
$$;

create trigger rooms_touch_activity
  before update on public.rooms
  for each row execute function public.touch_room_activity();

-- Deletes the rooms idle for longer than p_max_idle. Returns how many.
-- Server-side only: not callable by clients.
create function public.delete_inactive_rooms(
  p_max_idle interval default interval '24 hours'
)
returns integer
language sql security definer set search_path = ''
as $$
  with deleted as (
    delete from public.rooms r
    where r.last_activity_at < now() - p_max_idle
      and not exists (
        select 1 from public.players p
        where p.room_id = r.id and p.joined_at >= now() - p_max_idle
      )
    returning 1
  )
  select count(*)::integer from deleted;
$$;

revoke all on function public.touch_room_activity() from public, anon, authenticated;
revoke all on function public.delete_inactive_rooms(interval) from public, anon, authenticated;
grant execute on function public.delete_inactive_rooms(interval) to service_role;

-- Hourly job. cron.schedule with a job name replaces an existing job of that name.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

select cron.schedule(
  'delete-inactive-rooms',
  '17 * * * *',
  $$ select public.delete_inactive_rooms(); $$
);
