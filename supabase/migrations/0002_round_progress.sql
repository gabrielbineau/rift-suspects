-- Rift Suspects: public progress of a round and Droid order timing.
--
-- round_progress says who has finished a step ("has seen their role", later
-- "has voted"), never what they saw or voted. It is the non-secret source of
-- the "4/6 players have seen their role" indicator: round_roles stays owner-only.

create table public.round_progress (
  round_id uuid not null references public.rounds (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  step text not null check (step in ('REVEAL', 'VOTING')),
  done_at timestamptz not null default now(),
  primary key (round_id, player_id, step)
);
create index round_progress_player_id_idx on public.round_progress (player_id);

revoke all on public.round_progress from anon, authenticated;
grant select on public.round_progress to authenticated;

alter table public.round_progress enable row level security;

create policy "members read the round's progress" on public.round_progress
  for select to authenticated
  using ((select public.is_room_member(public.round_room_id(round_id))));

alter publication supabase_realtime add table public.round_progress;

-- When the caller's next Droid order of the round will be sent (null if none).
-- Orders stay hidden until sent (RLS on droid_orders); this only gives the time,
-- so the Droid's page can refresh at that moment instead of polling.
create function public.my_next_droid_order_at(p_round_id uuid)
returns timestamptz
language sql stable security definer set search_path = ''
as $$
  select min(o.sent_at)
  from public.droid_orders o
  join public.players p on p.id = o.player_id
  where o.round_id = p_round_id
    and p.user_id = (select auth.uid())
    and o.sent_at > now();
$$;

revoke all on function public.my_next_droid_order_at(uuid) from public, anon;
grant execute on function public.my_next_droid_order_at(uuid) to authenticated;
