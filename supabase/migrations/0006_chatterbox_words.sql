-- v1.1: the Bavard receives a new secret word every N minutes, then ticks the
-- ones he placed (REGLES.md §4, §7). Same secrecy as droid_orders.

-- Secret: readable by its owner only, and only once sent (sent_at <= now()).
-- The first word is sent when the roles are dealt, the next ones are planned
-- at the top départ. `said` is written by the server (Server Action) only.
create table public.chatterbox_words (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  word text not null,
  sent_at timestamptz not null,
  said boolean not null default false
);
create index chatterbox_words_player_id_idx on public.chatterbox_words (player_id, sent_at);
create index chatterbox_words_round_id_idx on public.chatterbox_words (round_id);

-- Clients only read; the service_role (Server Actions) writes.
revoke all on public.chatterbox_words from anon, authenticated;
grant select on public.chatterbox_words to authenticated;
grant select, insert, update, delete on public.chatterbox_words to service_role;

alter table public.chatterbox_words enable row level security;

create policy "bavards read their own sent words" on public.chatterbox_words
  for select to authenticated
  using ((select public.is_own_player(player_id)) and sent_at <= now());

-- When the caller's next word of the round will be sent (null if none), so
-- the Bavard's page can refresh at that moment instead of polling.
create function public.my_next_chatterbox_word_at(p_round_id uuid)
returns timestamptz
language sql stable security definer set search_path = ''
as $$
  select min(w.sent_at)
  from public.chatterbox_words w
  join public.players p on p.id = w.player_id
  where w.round_id = p_round_id
    and p.user_id = (select auth.uid())
    and w.sent_at > now();
$$;

revoke all on function public.my_next_chatterbox_word_at(uuid) from public, anon;
grant execute on function public.my_next_chatterbox_word_at(uuid) to authenticated;
