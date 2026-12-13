create table public.roads (
  id uuid primary key default gen_random_uuid(),
  road_code text not null unique,
  name text not null check (length(btrim(name)) between 2 and 120),
  area text not null check (length(btrim(area)) between 2 and 120),
  description text check (description is null or length(description) <= 1000),
  road_type text check (road_type is null or length(btrim(road_type)) between 2 and 60),
  latitude numeric(9, 6) not null check (latitude between -90 and 90),
  longitude numeric(9, 6) not null check (longitude between -180 and 180),
  is_active boolean not null default true,
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint roads_code_format check (road_code ~ '^[A-Z0-9][A-Z0-9_-]{1,23}$')
);

create index roads_active_name_index on public.roads (is_active, name);
create index roads_area_index on public.roads (area);

create function public.has_active_profile()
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
      and is_active
  );
$$;

revoke all on function public.has_active_profile() from public, anon;
grant execute on function public.has_active_profile() to authenticated;

create function public.set_road_audit_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.road_code = upper(btrim(new.road_code));

  if tg_op = 'INSERT' then
    new.created_by = (select auth.uid());
    new.updated_by = (select auth.uid());
    new.created_at = now();
  else
    new.created_by = old.created_by;
    new.created_at = old.created_at;
    new.updated_by = (select auth.uid());
  end if;

  new.updated_at = now();
  return new;
end;
$$;

create trigger roads_set_audit_metadata
before insert or update on public.roads
for each row
execute function public.set_road_audit_metadata();

revoke all on function public.set_road_audit_metadata() from public, anon, authenticated;

alter table public.roads enable row level security;

revoke all on table public.roads from public, anon, authenticated;
grant select (
  id, road_code, name, area, description, road_type,
  latitude, longitude, is_active, created_at, updated_at
) on table public.roads to authenticated;
grant insert (road_code, name, area, description, road_type, latitude, longitude)
  on table public.roads to authenticated;
grant update (road_code, name, area, description, road_type, latitude, longitude, is_active)
  on table public.roads to authenticated;
grant all on table public.roads to service_role;

create policy roads_select_active_or_administrator
on public.roads
for select
to authenticated
using (
  (select public.has_active_profile())
  and (is_active or (select public.is_active_administrator()))
);

create policy roads_insert_administrator
on public.roads
for insert
to authenticated
with check ((select public.is_active_administrator()));

create policy roads_update_administrator
on public.roads
for update
to authenticated
using ((select public.is_active_administrator()))
with check ((select public.is_active_administrator()));
