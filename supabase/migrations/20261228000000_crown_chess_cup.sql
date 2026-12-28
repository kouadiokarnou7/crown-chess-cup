-- ============================================================================
-- CROWN CHESS CUP — Édition 01 (Migration initiale Supabase / PostgreSQL)
-- 30 participants max • Système Suisse 5 rondes • 10 min Chess.com • 1 500 FCFA
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Table des inscriptions & classement joueurs
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  seat_number integer not null unique check (seat_number between 1 and 30),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  chess_com_username text not null,
  chess_com_avatar text,
  chess_com_rating integer not null default 0,
  whatsapp text not null check (char_length(trim(whatsapp)) >= 6),
  email text,
  skill_level text not null default 'debutant' check (skill_level in ('novice', 'debutant', 'amateur')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'confirmed')),
  payment_reference text,
  points numeric(3,1) not null default 0,
  buchholz numeric(4,1) not null default 0,
  wins integer not null default 0,
  draws integer not null default 0,
  losses integer not null default 0,
  created_at timestamptz not null default now()
);

-- Unicité insensible à la casse du pseudo Chess.com
create unique index if not exists registrations_chess_username_lower_idx
  on public.registrations (lower(chess_com_username));

-- 2. Table des 5 rondes suisses
create table if not exists public.rounds (
  round_number integer primary key check (round_number between 1 and 5),
  status text not null default 'upcoming' check (status in ('upcoming', 'live', 'completed')),
  scheduled_label text not null default ''
);

insert into public.rounds (round_number, status, scheduled_label)
values
  (1, 'upcoming', 'Ronde 1 — Ouverture'),
  (2, 'upcoming', 'Ronde 2 — Montée en Pression'),
  (3, 'upcoming', 'Ronde 3 — Mi-Tournoi'),
  (4, 'upcoming', 'Ronde 4 — Avant-Dernier Virage'),
  (5, 'upcoming', 'Ronde 5 — Finale Suisse')
on conflict (round_number) do nothing;

-- 3. Table des appariements / matchs par ronde
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  round_number integer not null references public.rounds(round_number) on delete cascade,
  board_number integer not null check (board_number >= 1),
  white_player_id uuid not null references public.registrations(id) on delete cascade,
  black_player_id uuid references public.registrations(id) on delete set null,
  result text not null default 'pending' check (result in ('pending', '1-0', '0-1', '1/2-1/2')),
  chess_com_game_url text,
  created_at timestamptz not null default now()
);

create index if not exists matches_round_idx on public.matches (round_number, board_number);

-- 4. Vue publique sans données personnelles (WhatsApp / Email masqués)
create or replace view public.public_registrations as
select
  id,
  seat_number,
  full_name,
  chess_com_username,
  chess_com_avatar,
  chess_com_rating,
  skill_level,
  payment_status,
  points,
  buchholz,
  wins,
  draws,
  losses,
  created_at
from public.registrations
order by points desc, buchholz desc, chess_com_rating desc, seat_number asc;

-- 5. Row Level Security (RLS)
alter table public.registrations enable row level security;
alter table public.rounds enable row level security;
alter table public.matches enable row level security;

-- Lecture publique sur rounds et matches
drop policy if exists "Public can view rounds" on public.rounds;
create policy "Public can view rounds"
  on public.rounds for select
  using (true);

drop policy if exists "Public can view matches" on public.matches;
create policy "Public can view matches"
  on public.matches for select
  using (true);

-- Lecture publique contrôlée sur registrations (l'API Next.js filtre WhatsApp/email)
drop policy if exists "Public can view registrations" on public.registrations;
create policy "Public can view registrations"
  on public.registrations for select
  using (true);

-- Insertion publique autorisée tant que le plafond de 30 joueurs n'est pas atteint
drop policy if exists "Public can register under 30 players" on public.registrations;
create policy "Public can register under 30 players"
  on public.registrations for insert
  with check ((select count(*) from public.registrations) < 30);
