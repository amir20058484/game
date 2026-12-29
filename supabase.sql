create table if not exists public.leaderboard_scores (
  id bigint generated always as identity primary key,
  player_name text not null check (char_length(player_name) between 2 and 24),
  rating integer not null check (rating between 100 and 5000),
  level integer not null check (level between 1 and 1000),
  correct integer not null default 0 check (correct between 0 and 1000),
  accuracy integer not null default 0 check (accuracy between 0 and 100),
  created_at timestamptz not null default now()
);

alter table public.leaderboard_scores enable row level security;

drop policy if exists "Anyone can read leaderboard" on public.leaderboard_scores;
create policy "Anyone can read leaderboard"
  on public.leaderboard_scores
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can submit a score" on public.leaderboard_scores;
create policy "Anyone can submit a score"
  on public.leaderboard_scores
  for insert
  to anon, authenticated
  with check (
    char_length(player_name) between 2 and 24
    and rating between 100 and 5000
    and level between 1 and 1000
    and correct between 0 and 1000
    and accuracy between 0 and 100
  );

create index if not exists leaderboard_scores_rating_idx
  on public.leaderboard_scores (rating desc, created_at desc);

grant select, insert on public.leaderboard_scores to anon, authenticated;
grant usage, select on sequence public.leaderboard_scores_id_seq to anon, authenticated;
