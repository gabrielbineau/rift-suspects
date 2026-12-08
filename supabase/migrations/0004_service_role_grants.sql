-- Rift Suspects: explicit privileges for the service_role.
--
-- Hosted Supabase projects no longer grant the Data API roles (anon,
-- authenticated, service_role) any privilege on new tables: every table needs
-- explicit GRANTs. Migrations 0001 and 0002 granted the client role
-- (authenticated) but relied on that default for the service_role, which the
-- Server Actions use (src/lib/supabase/admin.ts). On a hosted project, every
-- Server Action then failed with "permission denied for table rooms".
--
-- The service_role bypasses RLS: it is the only role that writes the game state.
-- supabase/config.jsonc sets api.auto_expose_new_tables = false so the local
-- stack behaves like a hosted project.

grant select, insert, update, delete on
  public.rooms, public.players, public.rounds, public.round_teams,
  public.round_roles, public.droid_orders, public.player_stats,
  public.role_guesses, public.rule_checks, public.round_scores,
  public.round_progress
to service_role;
