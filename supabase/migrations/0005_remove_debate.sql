-- v1.1: the DEBATE phase is gone, the debate happens during the vote
-- (STATS → VOTING, REGLES.md §4).

-- A round caught in DEBATE by the deployment moves on to VOTING, with a
-- fresh vote timer (the room's voting duration, 4 min by default).
update public.rounds r
set phase = 'VOTING',
    phase_ends_at = now() + make_interval(
      secs => coalesce((rm.settings ->> 'votingSeconds')::integer, 240)
    )
from public.rooms rm
where rm.id = r.room_id
  and r.phase = 'DEBATE';

update public.rooms set phase = 'VOTING' where phase = 'DEBATE';

alter table public.rooms drop constraint rooms_phase_check;
alter table public.rooms add constraint rooms_phase_check check (
  phase in ('LOBBY', 'REVEAL', 'PLAYING', 'STATS', 'VOTING', 'SCORING', 'FINISHED')
);

alter table public.rounds drop constraint rounds_phase_check;
alter table public.rounds add constraint rounds_phase_check check (
  phase in ('REVEAL', 'PLAYING', 'STATS', 'VOTING', 'SCORING', 'FINISHED')
);
