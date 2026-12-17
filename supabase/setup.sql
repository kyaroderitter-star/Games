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
           'id', p.id, 'name', p.name,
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
  return json_build_object('id', r.id, 'name', r.name, 'data', r.data);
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

create or replace function public.pz_logout(p_token text) returns json
language sql security definer set search_path = public, extensions as $$
  delete from pz_tokens where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  select json_build_object('ok', true);
$$;

-- Rechten: alleen deze functies en de ranglijst-view zijn publiek.
revoke execute on function public.pz_new_token(uuid), public.pz_check(uuid, text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function public.pz_new_token(uuid), public.pz_check(uuid, text) from anon, authenticated';
    execute 'grant execute on function public.pz_register(text, text), public.pz_login(text, text), public.pz_me(uuid, text), public.pz_save(uuid, text, jsonb), public.pz_logout(text), public.pz_list() to anon, authenticated';
  end if;
end $$;

-- Laat de API het nieuwe schema meteen zien.
notify pgrst, 'reload schema';
