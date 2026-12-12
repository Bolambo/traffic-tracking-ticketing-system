create type public.app_role as enum (
  'administrator',
  'traffic_officer',
  'finance_officer'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) > 0),
  email text not null check (length(btrim(email)) > 0),
  phone text,
  role public.app_role not null default 'traffic_officer',
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_email_lower_unique
  on public.profiles (lower(email));

create index profiles_active_role_index
  on public.profiles (role, is_active);

create function public.is_active_administrator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'administrator'::public.app_role
      and is_active
  );
$$;

revoke all on function public.is_active_administrator() from public, anon;
grant execute on function public.is_active_administrator() to authenticated;

create function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_profile_updated_at();

create function public.prevent_last_active_administrator_deactivation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role = 'administrator'::public.app_role
    and old.is_active
    and (new.role <> 'administrator'::public.app_role or not new.is_active) then
    perform pg_advisory_xact_lock(18444, 1);

    if not exists (
      select 1
      from public.profiles
      where id <> old.id
        and role = 'administrator'::public.app_role
        and is_active
    ) then
      raise exception 'At least one active administrator must remain.'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_preserve_active_administrator
before update of role, is_active on public.profiles
for each row
execute function public.prevent_last_active_administrator_deactivation();

create function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1)
    ),
    new.email,
    'traffic_officer'::public.app_role,
    false
  );

  return new;
end;
$$;

revoke all on function public.create_profile_for_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created_create_profile
after insert on auth.users
for each row
execute function public.create_profile_for_auth_user();

alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

create policy profiles_select_self_or_active_administrator
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or (select public.is_active_administrator())
);
