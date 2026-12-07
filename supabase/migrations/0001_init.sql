-- Rift Suspects: initial schema, row level security and realtime.
-- Rules: docs/REGLES.md. Security model: CLAUDE.md "Sécurité et secret des rôles".
--
-- Write model: every game-state write goes through Server Actions using the
-- service_role key (which bypasses RLS). The only table a client may write to
-- directly is player_stats (own stats during STATS, any stats for the host).
-- Everything else is read-only for clients, and readable only by room members.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{5}$'),
  host_id uuid not null references auth.users (id) on delete cascade,
  format text not null default 'single' check (format in ('single', 'duo')),
  phase text not null default 'LOBBY' check (
    phase in ('LOBBY', 'REVEAL', 'PLAYING', 'STATS', 'DEBATE', 'VOTING', 'SCORING', 'FINISHED')
  ),
  settings jsonb not null default '{}'::jsonb,
  current_round integer not null default 0 check (current_round >= 0),
  created_at timestamptz not null default now()
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 20),
  team text not null default 'A' check (team in ('A', 'B')),
  is_host boolean not null default false,
  total_score integer not null default 0,
  joined_at timestamptz not null default now(),
  unique (room_id, user_id)
);
-- Nicknames are unique in a room, case-insensitive (REGLES.md §2).
create unique index players_room_nickname_key on public.players (room_id, lower(btrim(nickname)));
create index players_user_id_idx on public.players (user_id);

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  number integer not null check (number >= 1),
  phase text not null default 'REVEAL' check (
    phase in ('REVEAL', 'PLAYING', 'STATS', 'DEBATE', 'VOTING', 'SCORING', 'FINISHED')
  ),
  phase_ends_at timestamptz,
  game_started_at timestamptz,
  created_at timestamptz not null default now(),
  unique (room_id, number)
);

create table public.round_teams (
  round_id uuid not null references public.rounds (id) on delete cascade,
  team text not null check (team in ('A', 'B')),
  result text check (result in ('win', 'loss')),
  duration_seconds integer check (duration_seconds >= 0),
  primary key (round_id, team)
);

-- Secret: readable by its owner only.
create table public.round_roles (
  round_id uuid not null references public.rounds (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  role text not null check (
    role in ('impostor', 'superhero', 'serpentine', 'droid', 'twoFace', 'romeo', 'swindler', 'oracle', 'chatterbox')
  ),
  secret jsonb,
  seen_at timestamptz,
  primary key (round_id, player_id)
);
create index round_roles_player_id_idx on public.round_roles (player_id);

-- Secret: readable by its owner only, and only once sent (sent_at <= now()).
create table public.droid_orders (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  text text not null,
  sent_at timestamptz not null
);
create index droid_orders_player_id_idx on public.droid_orders (player_id, sent_at);
create index droid_orders_round_id_idx on public.droid_orders (round_id);

create table public.player_stats (
  round_id uuid not null references public.rounds (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  kills integer not null default 0 check (kills >= 0),
  deaths integer not null default 0 check (deaths >= 0),
  assists integer not null default 0 check (assists >= 0),
  damage integer not null default 0 check (damage >= 0),
  validated_by_host boolean not null default false,
  primary key (round_id, player_id)
);
create index player_stats_player_id_idx on public.player_stats (player_id);

-- Secret until the round reaches SCORING.
create table public.role_guesses (
  round_id uuid not null references public.rounds (id) on delete cascade,
  voter_id uuid not null references public.players (id) on delete cascade,
  target_id uuid not null references public.players (id) on delete cascade,
  guessed_role text not null check (
    guessed_role in ('impostor', 'superhero', 'serpentine', 'droid', 'twoFace', 'romeo', 'swindler', 'oracle', 'chatterbox')
  ),
  primary key (round_id, voter_id, target_id),
  check (voter_id <> target_id)
);
create index role_guesses_voter_id_idx on public.role_guesses (voter_id);
create index role_guesses_target_id_idx on public.role_guesses (target_id);

-- "Did they respect their rule?" votes (REGLES.md §7 option). Readable by the voter only.
create table public.rule_checks (
  round_id uuid not null references public.rounds (id) on delete cascade,
  voter_id uuid not null references public.players (id) on delete cascade,
  target_id uuid not null references public.players (id) on delete cascade,
  respected boolean not null,
  primary key (round_id, voter_id, target_id),
  check (voter_id <> target_id)
);
create index rule_checks_voter_id_idx on public.rule_checks (voter_id);
create index rule_checks_target_id_idx on public.rule_checks (target_id);

-- Round results. `role` is copied here so the SCORING reveal never needs
-- other players' round_roles rows, which stay owner-only.
create table public.round_scores (
  round_id uuid not null references public.rounds (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  role text not null check (
    role in ('impostor', 'superhero', 'serpentine', 'droid', 'twoFace', 'romeo', 'swindler', 'oracle', 'chatterbox')
  ),
  points integer not null,
  breakdown jsonb not null default '[]'::jsonb,
  primary key (round_id, player_id)
);
create index round_scores_player_id_idx on public.round_scores (player_id);

-- ---------------------------------------------------------------------------
-- Helper functions for policies.
-- SECURITY DEFINER so they can read players/rooms/rounds without recursing
-- into their RLS policies. They only answer yes/no about the caller.
-- ---------------------------------------------------------------------------

create function public.is_room_member(p_room_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.players
    where room_id = p_room_id and user_id = (select auth.uid())
  );
$$;

create function public.is_room_host(p_room_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.rooms
    where id = p_room_id and host_id = (select auth.uid())
  );
$$;

create function public.is_own_player(p_player_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.players
    where id = p_player_id and user_id = (select auth.uid())
  );
$$;

create function public.round_room_id(p_round_id uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select room_id from public.rounds where id = p_round_id;
$$;

create function public.round_phase(p_round_id uuid)
returns text
language sql stable security definer set search_path = ''
as $$
  select phase from public.rounds where id = p_round_id;
$$;

-- True when the player belongs to the room the round is played in.
create function public.player_in_round_room(p_player_id uuid, p_round_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.players p
    join public.rounds r on r.room_id = p.room_id
    where p.id = p_player_id and r.id = p_round_id
  );
$$;

revoke all on function
  public.is_room_member(uuid),
  public.is_room_host(uuid),
  public.is_own_player(uuid),
  public.round_room_id(uuid),
  public.round_phase(uuid),
  public.player_in_round_room(uuid, uuid)
from public, anon;
grant execute on function
  public.is_room_member(uuid),
  public.is_room_host(uuid),
  public.is_own_player(uuid),
  public.round_room_id(uuid),
  public.round_phase(uuid),
  public.player_in_round_room(uuid, uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges: clients (anon / authenticated) only read, except player_stats.
-- Anonymous sign-ins use the `authenticated` role; `anon` gets nothing.
-- ---------------------------------------------------------------------------

revoke all on
  public.rooms, public.players, public.rounds, public.round_teams,
  public.round_roles, public.droid_orders, public.player_stats,
  public.role_guesses, public.rule_checks, public.round_scores
from anon, authenticated;

grant select on
  public.rooms, public.players, public.rounds, public.round_teams,
  public.round_roles, public.droid_orders, public.player_stats,
  public.role_guesses, public.rule_checks, public.round_scores
to authenticated;

-- validated_by_host is never writable by a client: the host validates through a Server Action.
grant insert (round_id, player_id, kills, deaths, assists, damage) on public.player_stats to authenticated;
grant update (kills, deaths, assists, damage) on public.player_stats to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.rooms enable row level security;
alter table public.players enable row level security;
alter table public.rounds enable row level security;
alter table public.round_teams enable row level security;
alter table public.round_roles enable row level security;
alter table public.droid_orders enable row level security;
alter table public.player_stats enable row level security;
alter table public.role_guesses enable row level security;
alter table public.rule_checks enable row level security;
alter table public.round_scores enable row level security;

-- Public room state: visible to the room's members.
create policy "members read their room" on public.rooms
  for select to authenticated
  using ((select public.is_room_member(id)));

create policy "members read the room's players" on public.players
  for select to authenticated
  using ((select public.is_room_member(room_id)));

create policy "members read the room's rounds" on public.rounds
  for select to authenticated
  using ((select public.is_room_member(room_id)));

create policy "members read the round's team results" on public.round_teams
  for select to authenticated
  using ((select public.is_room_member(public.round_room_id(round_id))));

-- Secrets: owner only.
create policy "players read their own role" on public.round_roles
  for select to authenticated
  using ((select public.is_own_player(player_id)));

create policy "droids read their own sent orders" on public.droid_orders
  for select to authenticated
  using ((select public.is_own_player(player_id)) and sent_at <= now());

create policy "voters read their own rule checks" on public.rule_checks
  for select to authenticated
  using ((select public.is_own_player(voter_id)));

-- Votes: own votes always, the whole room's once the round is in SCORING (or later).
create policy "voters read own votes, members read all at scoring" on public.role_guesses
  for select to authenticated
  using (
    (select public.is_own_player(voter_id))
    or (
      public.round_phase(round_id) in ('SCORING', 'FINISHED')
      and (select public.is_room_member(public.round_room_id(round_id)))
    )
  );

-- Scores: the room, once the round is in SCORING (or later).
create policy "members read scores at scoring" on public.round_scores
  for select to authenticated
  using (
    public.round_phase(round_id) in ('SCORING', 'FINISHED')
    and (select public.is_room_member(public.round_room_id(round_id)))
  );

-- Stats are public within the room (they come from LoL's end screen).
create policy "members read the round's stats" on public.player_stats
  for select to authenticated
  using ((select public.is_room_member(public.round_room_id(round_id))));

-- Each player writes their own stats during STATS; the host can write anyone's.
create policy "players insert own stats during STATS" on public.player_stats
  for insert to authenticated
  with check (
    public.round_phase(round_id) = 'STATS'
    and public.player_in_round_room(player_id, round_id)
    and (
      (select public.is_own_player(player_id))
      or (select public.is_room_host(public.round_room_id(round_id)))
    )
  );

create policy "players update own stats during STATS" on public.player_stats
  for update to authenticated
  using (
    public.round_phase(round_id) = 'STATS'
    and (
      (select public.is_own_player(player_id))
      or (select public.is_room_host(public.round_room_id(round_id)))
    )
  )
  with check (
    public.round_phase(round_id) = 'STATS'
    and (
      (select public.is_own_player(player_id))
      or (select public.is_room_host(public.round_room_id(round_id)))
    )
  );

-- ---------------------------------------------------------------------------
-- Realtime (postgres_changes respects RLS for each subscriber).
-- role_guesses and rule_checks are not published: progress indicators will
-- come from a non-secret source, never from the vote rows themselves.
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table
  public.rooms, public.players, public.rounds, public.round_teams,
  public.round_roles, public.droid_orders, public.player_stats,
  public.round_scores;
