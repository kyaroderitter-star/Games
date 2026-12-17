-- Pauze: database voor inloggen (naam + pincode) en de ranglijst.
-- Plak dit in Supabase → SQL Editor → Run. Mag je vaker draaien (idempotent).
-- Staat los van Supabase Auth: spelers hebben alleen een naam en pincode.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.pz_players (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 24),
  name_key     text not null unique,
  pin_hash     text not null,
  data         jsonb not null default '{}'::jsonb,
  fails        int not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.pz_tokens (
  token_hash text primary key,
  player_id  uuid not null references public.pz_players(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists pz_tokens_player on public.pz_tokens(player_id);

-- Profielfoto: klein vierkant plaatje (data-URL), met een versienummer zodat de site hem alleen opnieuw ophaalt als hij verandert.
alter table public.pz_players add column if not exists avatar text;
alter table public.pz_players add column if not exists avatar_v int not null default 0;

-- Niemand leest of schrijft de tabellen direct: alleen via de view en functies hieronder.
alter table public.pz_players enable row level security;
alter table public.pz_tokens  enable row level security;
revoke all on public.pz_players, public.pz_tokens from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on public.pz_players, public.pz_tokens from anon, authenticated';
  end if;
end $$;

-- Publieke ranglijst via een functie: naam + alleen de laatste 9 dagen, arcade, totalen en reeks. Geen pincodes.
drop view if exists public.pz_board;
create or replace function public.pz_list() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
           'id', p.id, 'name', p.name, 'av', case when p.avatar is null then 0 else p.avatar_v end,
           'data', jsonb_build_object(
             'days', coalesce((select jsonb_object_agg(e.key, e.value)
                                 from jsonb_each(case when jsonb_typeof(p.data->'days') = 'object' then p.data->'days' else '{}'::jsonb end) e
                                where e.key >= to_char(current_date - 9, 'YYYY-MM-DD')), '{}'::jsonb),
             'arcade', coalesce(p.data->'arcade', '{}'::jsonb),
             'totals', coalesce(p.data->'totals', '{}'::jsonb),
             'streak', coalesce(p.data->'streak', '{}'::jsonb)))), '[]'::json)
    from public.pz_players p
$$;

-- Naam netjes maken: spaties samenvoegen en trimmen.
create or replace function public.pz_clean(p text) returns text
language sql immutable set search_path = public as $$ select btrim(regexp_replace(coalesce(p, ''), '\s+', ' ', 'g')) $$;

create or replace function public.pz_new_token(p_player uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_token text := encode(gen_random_bytes(24), 'hex');
begin
  insert into pz_tokens(token_hash, player_id) values (encode(digest(v_token, 'sha256'), 'hex'), p_player);
  -- maximaal 10 apparaten per speler
  delete from pz_tokens where player_id = p_player and token_hash in (
    select token_hash from pz_tokens where player_id = p_player order by created_at desc offset 10);
  return v_token;
end $$;

create or replace function public.pz_register(p_name text, p_pin text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := pz_clean(p_name); v_id uuid;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 24 then return json_build_object('error', 'naam_ongeldig'); end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4,6}$' then return json_build_object('error', 'pin_ongeldig'); end if;
  begin
    insert into pz_players(name, name_key, pin_hash)
    values (v_name, lower(v_name), crypt(p_pin, gen_salt('bf', 8)))
    returning id into v_id;
  exception when unique_violation then
    return json_build_object('error', 'naam_bezet');
  end;
  return json_build_object('id', v_id, 'name', v_name, 'token', pz_new_token(v_id));
end $$;

create or replace function public.pz_login(p_name text, p_pin text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare r pz_players;
begin
  select * into r from pz_players where name_key = lower(pz_clean(p_name));
  if not found then return json_build_object('error', 'onbekend'); end if;
  if r.locked_until is not null and r.locked_until > now() then return json_build_object('error', 'geblokkeerd'); end if;
  if r.pin_hash <> crypt(coalesce(p_pin, ''), r.pin_hash) then
    update pz_players
       set fails = case when fails + 1 >= 5 then 0 else fails + 1 end,
           locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' else null end
     where id = r.id;
    return json_build_object('error', 'pin_fout');
  end if;
  update pz_players set fails = 0, locked_until = null where id = r.id;
  return json_build_object('id', r.id, 'name', r.name, 'token', pz_new_token(r.id));
end $$;

create or replace function public.pz_check(p_id uuid, p_token text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from pz_tokens
                  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
                    and player_id = p_id)
$$;

create or replace function public.pz_me(p_id uuid, p_token text) returns json
language plpgsql stable security definer set search_path = public, extensions as $$
declare r pz_players;
begin
  if not pz_check(p_id, p_token) then return json_build_object('error', 'sessie'); end if;
  select * into r from pz_players where id = p_id;
  return json_build_object('id', r.id, 'name', r.name, 'data', r.data, 'avatar', r.avatar, 'av', r.avatar_v,
                           'admin', exists (select 1 from pz_admins a where a.name_key = r.name_key));
end $$;

create or replace function public.pz_save(p_id uuid, p_token text, p_data jsonb) returns json
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not pz_check(p_id, p_token) then return json_build_object('error', 'sessie'); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 200000 then
    return json_build_object('error', 'ongeldig');
  end if;
  update pz_players set data = p_data, updated_at = now() where id = p_id;
  return json_build_object('ok', true);
end $$;

create or replace function public.pz_set_avatar(p_id uuid, p_token text, p_avatar text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v int;
begin
  if not pz_check(p_id, p_token) then return json_build_object('error', 'sessie'); end if;
  if p_avatar is null or p_avatar = '' then
    update pz_players set avatar = null, avatar_v = avatar_v + 1 where id = p_id returning avatar_v into v;
    return json_build_object('ok', true, 'av', 0);
  end if;
  if length(p_avatar) > 70000 or p_avatar !~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$' then
    return json_build_object('error', 'ongeldig');
  end if;
  update pz_players set avatar = p_avatar, avatar_v = avatar_v + 1 where id = p_id returning avatar_v into v;
  return json_build_object('ok', true, 'av', v);
end $$;

create or replace function public.pz_avatars(p_ids uuid[]) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'av', avatar_v, 'avatar', avatar)), '[]'::json)
    from (select id, avatar_v, avatar from pz_players
           where id = any(coalesce(p_ids, '{}')) and avatar is not null limit 200) x
$$;

create or replace function public.pz_logout(p_token text) returns json
language sql security definer set search_path = public, extensions as $$
  delete from pz_tokens where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  select json_build_object('ok', true);
$$;


-- ===== Beheerders: alleen zij zien de speeltijd =====
create table if not exists public.pz_admins (name_key text primary key);
alter table public.pz_admins enable row level security;
revoke all on public.pz_admins from public;
insert into public.pz_admins(name_key) values ('kyaro de ritter') on conflict do nothing;

create or replace function public.pz_is_admin(p_id uuid, p_token text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select pz_check(p_id, p_token)
     and exists (select 1 from pz_players p join pz_admins a on a.name_key = p.name_key where p.id = p_id)
$$;

-- ===== Speeltijd: per dag, per speler (of 'gast') en per spel =====
create table if not exists public.pz_playtime (
  day        date not null,
  player_key text not null,             -- speler-id, of 'gast' voor niet-ingelogde bezoekers
  game       text not null,
  ms         bigint not null default 0,  -- actieve speeltijd in milliseconden
  sessions   int not null default 0,     -- aantal keer dat het spel geopend is
  updated_at timestamptz not null default now(),
  primary key (day, player_key, game)
);
alter table public.pz_playtime enable row level security;
revoke all on public.pz_playtime from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on public.pz_playtime from anon, authenticated';
  end if;
end $$;

create or replace function public.pz_log(p_id uuid, p_token text, p_entries jsonb) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_key text := 'gast'; e jsonb; v_day date; v_ms bigint; v_s int; n int := 0;
begin
  if p_id is not null and pz_check(p_id, p_token) then v_key := p_id::text; end if;
  if p_entries is null or jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) > 40 then
    return json_build_object('error', 'ongeldig');
  end if;
  for e in select value from jsonb_array_elements(p_entries) loop
    begin
      v_day := (e->>'day')::date;
      v_ms  := least(greatest(coalesce((e->>'ms')::bigint, 0), 0), 900000);   -- max 15 min per melding
      v_s   := least(greatest(coalesce((e->>'s')::int, 0), 0), 5);
    exception when others then continue;
    end;
    if v_day is null or v_day < current_date - 2 or v_day > current_date + 1 then continue; end if;
    if coalesce(e->>'game', '') !~ '^[a-z0-9]{1,20}$' then continue; end if;
    if v_ms = 0 and v_s = 0 then continue; end if;
    insert into pz_playtime(day, player_key, game, ms, sessions)
    values (v_day, v_key, e->>'game', v_ms, v_s)
    on conflict (day, player_key, game) do update
      set ms = pz_playtime.ms + excluded.ms,
          sessions = pz_playtime.sessions + excluded.sessions,
          updated_at = now();
    n := n + 1;
  end loop;
  return json_build_object('ok', true, 'n', n);
end $$;

-- Speeltijd-overzicht: alleen voor beheerders (zie pz_admins).
create or replace function public.pz_stats(p_days int, p_id uuid, p_token text) returns json
language plpgsql stable security definer set search_path = public, extensions as $$
declare d int := least(greatest(coalesce(p_days, 7), 1), 90);
        since date := current_date - (least(greatest(coalesce(p_days, 7), 1), 90) - 1);
        mine text;
begin
  if not pz_is_admin(p_id, p_token) then return json_build_object('error', 'geen_toegang'); end if;
  mine := p_id::text;
  return json_build_object(
    'days', d,
    'per_player', (select coalesce(json_agg(x order by x.ms desc), '[]'::json) from (
                   select coalesce(p.name, '(gasten)') as name, sum(t.ms) as ms, sum(t.sessions) as sessions,
                          count(distinct t.day) as days, count(distinct t.game) as games
                     from pz_playtime t left join pz_players p on p.id::text = t.player_key
                    where t.day >= since group by coalesce(p.name, '(gasten)')) x),
    'total_ms', (select coalesce(sum(ms), 0) from pz_playtime where day >= since),
    'sessions', (select coalesce(sum(sessions), 0) from pz_playtime where day >= since),
    'players',  (select count(distinct player_key) from pz_playtime where day >= since and player_key <> 'gast'),
    'per_game', (select coalesce(json_agg(x order by x.ms desc), '[]'::json) from (
                   select game, sum(ms) as ms, sum(sessions) as sessions,
                          count(distinct player_key) filter (where player_key <> 'gast') as players
                     from pz_playtime where day >= since group by game) x),
    'per_day',  (select coalesce(json_agg(x order by x.day), '[]'::json) from (
                   select day, sum(ms) as ms, count(distinct player_key) filter (where player_key <> 'gast') as players
                     from pz_playtime where day >= since group by day) x),
    'mine',     case when mine is null then null else (select coalesce(json_agg(x order by x.ms desc), '[]'::json) from (
                   select game, sum(ms) as ms, sum(sessions) as sessions
                     from pz_playtime where player_key = mine group by game) x) end
  );
end $$;

-- Voor de beheerder (Supabase → Table editor / SQL): speeltijd per persoon. Niet publiek.
create or replace view public.pz_speeltijd with (security_invoker = true) as
  select t.day as dag, coalesce(p.name, '(gast)') as speler, t.game as spel,
         round(t.ms / 60000.0, 1) as minuten, t.sessions as sessies, t.updated_at as bijgewerkt
    from public.pz_playtime t
    left join public.pz_players p on p.id::text = t.player_key;
revoke all on public.pz_speeltijd from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on public.pz_speeltijd from anon, authenticated';
  end if;
end $$;

-- Rechten: alleen deze functies en de ranglijst-view zijn publiek.
revoke execute on function public.pz_new_token(uuid), public.pz_check(uuid, text), public.pz_is_admin(uuid, text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function public.pz_new_token(uuid), public.pz_check(uuid, text), public.pz_is_admin(uuid, text) from anon, authenticated';
    execute 'revoke all on public.pz_admins from anon, authenticated';
    execute 'grant execute on function public.pz_register(text, text), public.pz_login(text, text), public.pz_me(uuid, text), public.pz_save(uuid, text, jsonb), public.pz_logout(text), public.pz_list(), public.pz_log(uuid, text, jsonb), public.pz_stats(int, uuid, text), public.pz_set_avatar(uuid, text, text), public.pz_avatars(uuid[]) to anon, authenticated';
  end if;
end $$;

-- Laat de API het nieuwe schema meteen zien.
notify pgrst, 'reload schema';
