-- House roles Mime and Voleur (REGLES.md §3): allow them wherever a role is stored.

alter table public.round_roles drop constraint round_roles_role_check;
alter table public.round_roles add constraint round_roles_role_check check (
  role in ('impostor', 'superhero', 'serpentine', 'droid', 'twoFace', 'romeo', 'swindler', 'oracle', 'chatterbox', 'neophyte', 'mime', 'thief')
);

alter table public.role_guesses drop constraint role_guesses_guessed_role_check;
alter table public.role_guesses add constraint role_guesses_guessed_role_check check (
  guessed_role in ('impostor', 'superhero', 'serpentine', 'droid', 'twoFace', 'romeo', 'swindler', 'oracle', 'chatterbox', 'neophyte', 'mime', 'thief')
);

alter table public.round_scores drop constraint round_scores_role_check;
alter table public.round_scores add constraint round_scores_role_check check (
  role in ('impostor', 'superhero', 'serpentine', 'droid', 'twoFace', 'romeo', 'swindler', 'oracle', 'chatterbox', 'neophyte', 'mime', 'thief')
);
