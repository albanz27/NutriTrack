-- ─────────────────────────────────────────────────────────────
-- DATABASE DEL DIARIO ALIMENTARE (Supabase / PostgreSQL)
-- Incolla tutto questo file in Supabase → SQL Editor → New query → Run.
--
-- Tre tabelle: profiles (il tuo profilo), entries (le voci del diario),
-- weights (le pesate). Ogni riga contiene i dati in formato JSON ("data")
-- e appartiene a un utente ("user_id").
-- ─────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null,
  synced_at  timestamptz not null default now()
);

create table if not exists public.entries (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null,
  synced_at  timestamptz not null default now()
);

create table if not exists public.weights (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null,
  synced_at  timestamptz not null default now()
);

create index if not exists entries_user_synced on public.entries (user_id, synced_at);
create index if not exists weights_user_synced on public.weights (user_id, synced_at);

-- "synced_at" viene sempre impostato dall'orologio del SERVER a ogni modifica:
-- così ogni dispositivo sa cosa è cambiato dall'ultima volta che ha controllato.
create or replace function public.touch_synced_at() returns trigger
language plpgsql as $$
begin
  new.synced_at := now();
  return new;
end $$;

drop trigger if exists touch on public.profiles;
drop trigger if exists touch on public.entries;
drop trigger if exists touch on public.weights;
create trigger touch before insert or update on public.profiles for each row execute function public.touch_synced_at();
create trigger touch before insert or update on public.entries  for each row execute function public.touch_synced_at();
create trigger touch before insert or update on public.weights  for each row execute function public.touch_synced_at();

-- SICUREZZA (Row Level Security): ogni utente vede e modifica SOLO le sue righe.
alter table public.profiles enable row level security;
alter table public.entries  enable row level security;
alter table public.weights  enable row level security;

drop policy if exists "solo i miei dati" on public.profiles;
drop policy if exists "solo i miei dati" on public.entries;
drop policy if exists "solo i miei dati" on public.weights;
create policy "solo i miei dati" on public.profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "solo i miei dati" on public.entries  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "solo i miei dati" on public.weights  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
