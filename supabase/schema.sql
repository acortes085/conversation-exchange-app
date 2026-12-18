-- =====================================================================
-- LinguaMeet (Conversation Exchange clone) - Supabase schema
-- Ejecutar completo en: Supabase Dashboard > SQL Editor > New query
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. TABLAS
-- ---------------------------------------------------------------------

-- PROFILES -------------------------------------------------------------
create table public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  full_name      text,
  avatar_url     text,
  country        text,
  state          text,                       -- provincia / estado
  city           text,
  timezone       text,
  gender         text check (gender in ('male','female','other')),
  birth_year     smallint check (birth_year between 1900 and 2100),
  last_seen_at   timestamptz not null default now(),
  bio           text check (char_length(bio) <= 1000),
  interests      text[] not null default '{}',
  -- 'face_to_face' (presencial) y/o 'online' (chat texto/voz/video)
  modes          text[] not null default '{}'
                 check (modes <@ array['face_to_face','online']),
  -- Apps externas para practicar online (se usa junto a modes = 'online')
  chat_apps      text[] not null default '{}'
                 check (chat_apps <@ array['discord','zoom','whatsapp','skype','telegram',
                                           'google_meet','teams','messenger','signal','facetime','line','wechat','other']),
  rating_avg     numeric(3,2) not null default 0,
  reviews_count  integer      not null default 0,
  onboarded      boolean      not null default false,
  created_at     timestamptz  not null default now(),
  updated_at     timestamptz  not null default now()
);

create index profiles_country_idx   on public.profiles (lower(country));
create index profiles_city_idx      on public.profiles (lower(city));
create index profiles_modes_idx     on public.profiles using gin (modes);
create index profiles_rating_idx    on public.profiles (rating_avg desc, reviews_count desc);
create index profiles_created_idx   on public.profiles (created_at desc);
create index profiles_chat_apps_idx on public.profiles using gin (chat_apps);
create index profiles_lastseen_idx on public.profiles (last_seen_at desc);
create index profiles_state_idx     on public.profiles (lower(state));
create index profiles_timezone_idx  on public.profiles (timezone);

-- PROFILE_LANGUAGES (idiomas nativos / en aprendizaje) -------------------
create table public.profile_languages (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  language_code  text not null check (language_code ~ '^[a-z]{2,3}$'),  -- ISO 639
  kind           text not null check (kind in ('native','learning')),
  level          text check (level in ('A1','A2','B1','B2','C1','C2')),
  created_at     timestamptz not null default now(),
  unique (profile_id, language_code, kind),
  -- los nativos no llevan nivel; los que aprende sí
  check ((kind = 'native' and level is null) or (kind = 'learning' and level is not null))
);

create index profile_languages_lookup_idx on public.profile_languages (kind, language_code, profile_id);

-- CONVERSATIONS (1 a 1; user_a < user_b garantiza una sola por pareja) ----
create table public.conversations (
  id               uuid primary key default gen_random_uuid(),
  user_a           uuid not null references public.profiles(id) on delete cascade,
  user_b           uuid not null references public.profiles(id) on delete cascade,
  last_message_at  timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create index conversations_user_a_idx on public.conversations (user_a, last_message_at desc);
create index conversations_user_b_idx on public.conversations (user_b, last_message_at desc);

-- MESSAGES ---------------------------------------------------------------
create table public.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations(id) on delete cascade,
  sender_id        uuid not null references public.profiles(id) on delete cascade,
  content          text not null check (char_length(content) between 1 and 4000),
  read_at          timestamptz,
  created_at       timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- REVIEWS ------------------------------------------------------------------
create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  reviewer_id  uuid not null references public.profiles(id) on delete cascade,
  reviewee_id  uuid not null references public.profiles(id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  comment      text check (char_length(comment) <= 1000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (reviewer_id <> reviewee_id),
  unique (reviewer_id, reviewee_id)          -- máx. una reseña por pareja
);

create index reviews_reviewee_idx on public.reviews (reviewee_id, created_at desc);

-- RESOURCES (temas de conversación y frases de supervivencia) --------------
create table public.resources (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null check (kind in ('topic','phrase')),
  language_code  text not null check (language_code ~ '^[a-z]{2,3}$'),
  category       text,
  content        text not null,        -- tema o frase en el idioma
  translation    text,                 -- ayuda opcional (inglés)
  created_at     timestamptz not null default now()
);

create index resources_lookup_idx on public.resources (kind, language_code);

-- ---------------------------------------------------------------------
-- 2. FUNCIONES AUXILIARES Y TRIGGERS
-- ---------------------------------------------------------------------

-- updated_at genérico
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger reviews_set_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();

-- TRIGGER 1: crear perfil al registrarse (Google OAuth) -------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- TRIGGER 2: recalcular rating_avg / reviews_count ------------------------
create or replace function public.recalc_profile_rating(p_profile uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles p
     set rating_avg    = coalesce(s.avg_rating, 0),
         reviews_count = coalesce(s.cnt, 0)
    from (
      select round(avg(rating)::numeric, 2) as avg_rating, count(*)::int as cnt
        from public.reviews
       where reviewee_id = p_profile
    ) s
   where p.id = p_profile;
$$;

create or replace function public.handle_review_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('INSERT','UPDATE') then
    perform public.recalc_profile_rating(new.reviewee_id);
  end if;
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.reviewee_id <> new.reviewee_id) then
    perform public.recalc_profile_rating(old.reviewee_id);
  end if;
  return null;
end $$;

create trigger reviews_recalc_rating
  after insert or update or delete on public.reviews
  for each row execute function public.handle_review_change();

-- Actualizar last_message_at de la conversación ---------------------------
create or replace function public.handle_new_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations set last_message_at = new.created_at
   where id = new.conversation_id;
  return null;
end $$;

create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.handle_new_message();

-- Helper: ¿es el usuario actual participante de la conversación? -----------
create or replace function public.is_conversation_member(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversations c
     where c.id = p_conversation
       and auth.uid() in (c.user_a, c.user_b)
  );
$$;

-- Helper: ¿existe conversación previa entre dos usuarios? -----------------
create or replace function public.have_conversation(p_x uuid, p_y uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversations c
     where c.user_a = least(p_x, p_y)
       and c.user_b = greatest(p_x, p_y)
  );
$$;

-- Obtener o crear conversación con otro usuario (orden canónico) ------------
create or replace function public.get_or_create_conversation(p_other uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
begin
  if v_me is null then raise exception 'not authenticated'; end if;
  if v_me = p_other then raise exception 'cannot chat with yourself'; end if;
  if not exists (select 1 from public.profiles where id = p_other) then
    raise exception 'user not found';
  end if;

  insert into public.conversations (user_a, user_b)
  values (least(v_me, p_other), greatest(v_me, p_other))
  on conflict (user_a, user_b) do nothing;

  select id into v_id from public.conversations
   where user_a = least(v_me, p_other) and user_b = greatest(v_me, p_other);
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- 3. BUSCADOR (RPC) - respeta RLS (security invoker)
-- ---------------------------------------------------------------------
create or replace function public.search_profiles(
  p_native     text default null,   -- idioma que HABLA nativamente el compañero
  p_learning   text default null,   -- idioma que el compañero APRENDE
  p_level_min  text default null,   -- nivel mínimo del idioma que aprende (A1..C2)
  p_level_max  text default null,   -- nivel máximo (A1..C2)
  p_country    text default null,
  p_state      text default null,
  p_city       text default null,
  p_timezone   text default null,   -- zona IANA, p. ej. 'Europe/Madrid'
  p_mode       text default null,   -- 'face_to_face' | 'online'
  p_chat_app   text default null,   -- 'discord' | 'zoom' | 'whatsapp' ...
  p_gender     text default null,   -- 'male' | 'female' | 'other'
  p_age_min    int  default null,
  p_age_max    int  default null,
  p_keyword    text default null,   -- busca en biografía e intereses
  p_sort       text default 'recent', -- 'recent' | 'rating' | 'last_seen'
  p_limit      int  default 24,
  p_offset     int  default 0
)
returns setof public.profiles
language sql
stable
security invoker
as $$
  select p.*
    from public.profiles p
   where p.onboarded
     and p.id <> auth.uid()
     and (p_native   is null or exists (select 1 from public.profile_languages l
            where l.profile_id = p.id and l.kind = 'native'   and l.language_code = p_native))
     and (p_learning is null or exists (select 1 from public.profile_languages l
            where l.profile_id = p.id and l.kind = 'learning' and l.language_code = p_learning))
     and (
       (p_level_min is null and p_level_max is null)
       or exists (select 1 from public.profile_languages l
            where l.profile_id = p.id and l.kind = 'learning'
              and (p_learning  is null or l.language_code = p_learning)
              and (p_level_min is null or l.level >= p_level_min)
              and (p_level_max is null or l.level <= p_level_max))
     )
     and (p_country  is null or lower(p.country) = lower(p_country))
     and (p_state    is null or lower(p.state)   = lower(p_state))
     and (p_city     is null or lower(p.city)    = lower(p_city))
     and (p_timezone is null or p.timezone = p_timezone)
     and (p_mode     is null or p_mode = any (p.modes))
     and (p_chat_app is null or p_chat_app = any (p.chat_apps))
     and (p_gender   is null or p.gender = p_gender)
     and (p_age_min  is null or extract(year from now())::int - p.birth_year >= p_age_min)
     and (p_age_max  is null or extract(year from now())::int - p.birth_year <= p_age_max)
     and (p_keyword  is null or p_keyword = ''
          or p.bio ilike '%' || p_keyword || '%'
          or array_to_string(p.interests, ' ') ilike '%' || p_keyword || '%')
   order by
     case when p_sort = 'rating'    then p.rating_avg     end desc nulls last,
     case when p_sort = 'rating'    then p.reviews_count  end desc nulls last,
     case when p_sort = 'last_seen' then p.last_seen_at   end desc nulls last,
     p.created_at desc
   limit  least(coalesce(p_limit, 24), 100)
   offset greatest(coalesce(p_offset, 0), 0);
$$;

-- ---------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.profile_languages  enable row level security;
alter table public.conversations      enable row level security;
alter table public.messages           enable row level security;
alter table public.reviews            enable row level security;
alter table public.resources          enable row level security;

-- PROFILES: lectura para usuarios autenticados; edición sólo del propio perfil.
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- (INSERT lo hace el trigger; DELETE se produce en cascada desde auth.users)

-- Impedir que el cliente toque rating_avg / reviews_count / created_at
revoke update on public.profiles from authenticated, anon;
grant update (full_name, avatar_url, country, state, city, timezone, gender,
              birth_year, last_seen_at, bio, interests, modes, chat_apps, onboarded)
  on public.profiles to authenticated;

-- PROFILE_LANGUAGES
create policy "plang_select_authenticated" on public.profile_languages
  for select to authenticated using (true);
create policy "plang_insert_own" on public.profile_languages
  for insert to authenticated with check (profile_id = auth.uid());
create policy "plang_update_own" on public.profile_languages
  for update to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "plang_delete_own" on public.profile_languages
  for delete to authenticated using (profile_id = auth.uid());

-- CONVERSATIONS: sólo los dos participantes
create policy "conv_select_member" on public.conversations
  for select to authenticated using (auth.uid() in (user_a, user_b));
create policy "conv_insert_member" on public.conversations
  for insert to authenticated
  with check (auth.uid() in (user_a, user_b) and user_a < user_b);
-- sin UPDATE/DELETE desde el cliente (last_message_at lo actualiza el trigger)

-- MESSAGES: leer/escribir sólo si eres participante; enviar como ti mismo
create policy "msg_select_member" on public.messages
  for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "msg_insert_member" on public.messages
  for insert to authenticated
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
-- el receptor puede marcar como leído (no el emisor); el contenido no se puede editar
create policy "msg_update_read_receiver" on public.messages
  for update to authenticated
  using (public.is_conversation_member(conversation_id) and sender_id <> auth.uid())
  with check (public.is_conversation_member(conversation_id) and sender_id <> auth.uid());
revoke update on public.messages from authenticated, anon;
grant update (read_at) on public.messages to authenticated;

-- REVIEWS
create policy "reviews_select_authenticated" on public.reviews
  for select to authenticated using (true);
create policy "reviews_insert_after_conversation" on public.reviews
  for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and reviewer_id <> reviewee_id
    and public.have_conversation(reviewer_id, reviewee_id)
  );
create policy "reviews_update_own" on public.reviews
  for update to authenticated
  using (reviewer_id = auth.uid())
  with check (reviewer_id = auth.uid() and public.have_conversation(reviewer_id, reviewee_id));
create policy "reviews_delete_own" on public.reviews
  for delete to authenticated using (reviewer_id = auth.uid());
-- no se puede cambiar reviewee_id/reviewer_id de una reseña existente
revoke update on public.reviews from authenticated, anon;
grant update (rating, comment) on public.reviews to authenticated;

-- RESOURCES: lectura pública, sin escritura desde el cliente
create policy "resources_select_all" on public.resources
  for select to anon, authenticated using (true);

-- Funciones: sólo usuarios autenticados
revoke execute on function public.get_or_create_conversation(uuid) from public, anon;
grant  execute on function public.get_or_create_conversation(uuid) to authenticated;
revoke execute on function public.recalc_profile_rating(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. REALTIME
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.messages;

-- ---------------------------------------------------------------------
-- 6. STORAGE: bucket público "avatars" (cada usuario sólo su carpeta <uid>/)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');
create policy "avatars_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_update_own_folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_delete_own_folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);


-- ---------------------------------------------------------------------
-- 7. FAVORITOS Y BUSQUEDAS GUARDADAS
-- ---------------------------------------------------------------------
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
