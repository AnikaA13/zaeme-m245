-- Anmeldekennung und Rettungscode gehören zum Konto, unabhängig vom Haushalt.
create table private.account_recovery (
  user_id uuid primary key references auth.users(id) on delete cascade deferrable initially deferred,
  username text not null unique,
  code_hash text not null check (code_hash ~ '^[a-f0-9]{64}$')
);
create table private.account_request_limits (
  bucket text primary key,
  started_at timestamptz not null,
  attempts integer not null
);
alter table private.account_recovery enable row level security;
alter table private.account_request_limits enable row level security;
revoke all on private.account_recovery, private.account_request_limits from public, anon, authenticated, service_role;

-- GoTrue legt Konto und Rettungsnachweis in derselben Transaktion an.
-- app_metadata kann nur die serverseitige Admin-API setzen.
create function private.initialize_username_account() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  handle text := split_part(new.email, '@', 1);
  digest text := new.raw_app_meta_data->>'zaeme_recovery_digest';
begin
  if digest is not null then
    if lower(split_part(new.email,'@',2)) <> 'login.zaeme.invalid' or handle !~ '^[a-z0-9][a-z0-9_-]{2,31}$' or digest !~ '^[a-f0-9]{64}$' then
      raise exception 'Ungültige Kontoregistrierung';
    end if;
    insert into private.account_recovery(user_id, username, code_hash)
      values(new.id, handle, digest);
    new.raw_app_meta_data := new.raw_app_meta_data - 'zaeme_recovery_digest';
  end if;
  return new;
end $$;
revoke all on function private.initialize_username_account() from public, anon, authenticated, service_role;
create trigger zaeme_initialize_username before insert or update of raw_app_meta_data on auth.users
  for each row execute function private.initialize_username_account();

-- Die Admin-API ergänzt app_metadata je nach GoTrue-Version erst nach dem INSERT.
-- Am Transaktionsende darf keine reservierte Kennung ohne Nachweis bestehen.
create function private.require_username_recovery() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from private.account_recovery where user_id = new.id) then
    raise exception 'Kontoregistrierung ist unvollständig';
  end if;
  return null;
end $$;
revoke all on function private.require_username_recovery() from public, anon, authenticated, service_role;
create constraint trigger zaeme_require_recovery after insert on auth.users
  deferrable initially deferred for each row
  when (lower(split_part(new.email,'@',2)) = 'login.zaeme.invalid')
  execute function private.require_username_recovery();

create function public.find_account_recovery(p_username text, p_old_hash text)
returns uuid language sql stable security definer set search_path = '' as $$
  select user_id from private.account_recovery
  where username = p_username and code_hash = p_old_hash;
$$;

-- GoTrue aktualisiert Passwort und app_metadata im selben Transaktionskontext.
-- Die zweite Prüfung unter der Zeilensperre lässt genau einen Versuch gewinnen.
create function private.rotate_recovery_on_reset() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  previous text := new.raw_app_meta_data->>'zaeme_previous_digest';
  replacement text := new.raw_app_meta_data->>'zaeme_next_digest';
begin
  if previous is not null or replacement is not null then
    update private.account_recovery set code_hash = replacement
    where user_id = new.id and code_hash = previous and previous <> replacement;
    if not found then raise exception 'Rettungscode nicht gültig'; end if;
    new.raw_app_meta_data := new.raw_app_meta_data - 'zaeme_previous_digest' - 'zaeme_next_digest';
  end if;
  return new;
end $$;
revoke all on function private.rotate_recovery_on_reset() from public, anon, authenticated, service_role;
create trigger zaeme_rotate_recovery before update of raw_app_meta_data on auth.users
  for each row execute function private.rotate_recovery_on_reset();

create function public.allow_account_request(p_bucket text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  allowed boolean;
begin
  delete from private.account_request_limits where started_at < now() - interval '1 hour';
  insert into private.account_request_limits as r (bucket, started_at, attempts)
  values (p_bucket, now(), 1)
  on conflict (bucket) do update set
    attempts = case when r.started_at < now() - interval '15 minutes' then 1 else r.attempts + 1 end,
    started_at = case when r.started_at < now() - interval '15 minutes' then now() else r.started_at end
  returning attempts <= 24 into allowed;
  return allowed;
end $$;
revoke all on function public.find_account_recovery(text,text), public.allow_account_request(text) from public, anon, authenticated;
grant execute on function public.find_account_recovery(text,text), public.allow_account_request(text) to service_role;

-- Eine Auth-Identität darf ihre interne Anmeldekennung nicht verschieben.
create function private.keep_username_identifier() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.email is distinct from old.email and
    ('login.zaeme.invalid' in (lower(split_part(old.email,'@',2)), lower(split_part(new.email,'@',2)))) then
    raise exception 'Anmeldekennung ist unveränderlich';
  end if;
  return new;
end $$;
revoke all on function private.keep_username_identifier() from public, anon, authenticated, service_role;
create trigger zaeme_keep_username_identifier before update of email on auth.users
  for each row execute function private.keep_username_identifier();
