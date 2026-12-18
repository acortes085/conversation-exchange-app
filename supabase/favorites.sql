-- =====================================================================
-- Favoritos y búsquedas guardadas
-- Ejecutar en: Supabase Dashboard > SQL Editor > New query
-- (también está añadido al final de schema.sql para instalaciones nuevas)
-- =====================================================================

-- FAVORITES: personas que un usuario marca como favoritas -------------------
create table if not exists public.favorites (
  user_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  favorite_id  uuid not null references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, favorite_id),
  check (user_id <> favorite_id)
);

create index if not exists favorites_user_idx on public.favorites (user_id, created_at desc);

-- SAVED_SEARCHES: filtros de búsqueda guardados (query string de /search) -----
create table if not exists public.saved_searches (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  query       text not null check (char_length(query) between 1 and 500),
  created_at  timestamptz not null default now(),
  unique (user_id, query)
);

create index if not exists saved_searches_user_idx on public.saved_searches (user_id, created_at desc);

-- RLS: cada usuario solo ve y gestiona lo suyo --------------------------------
alter table public.favorites       enable row level security;
alter table public.saved_searches  enable row level security;

drop policy if exists "fav_select_own" on public.favorites;
drop policy if exists "fav_insert_own" on public.favorites;
drop policy if exists "fav_delete_own" on public.favorites;
create policy "fav_select_own" on public.favorites
  for select to authenticated using (user_id = auth.uid());
create policy "fav_insert_own" on public.favorites
  for insert to authenticated with check (user_id = auth.uid());
create policy "fav_delete_own" on public.favorites
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "ss_select_own" on public.saved_searches;
drop policy if exists "ss_insert_own" on public.saved_searches;
drop policy if exists "ss_delete_own" on public.saved_searches;
create policy "ss_select_own" on public.saved_searches
  for select to authenticated using (user_id = auth.uid());
create policy "ss_insert_own" on public.saved_searches
  for insert to authenticated with check (user_id = auth.uid());
create policy "ss_delete_own" on public.saved_searches
  for delete to authenticated using (user_id = auth.uid());
