create table public.offenders (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (
    full_name = btrim(full_name, E' \t\n\r\f\013')
    and length(full_name) between 1 and 120
  ),
  phone text check (
    phone is null or (
      phone = btrim(phone, E' \t\n\r\f\013')
      and length(phone) between 1 and 40
    )
  ),
  address text check (
    address is null or (
      address = btrim(address, E' \t\n\r\f\013')
      and length(address) between 1 and 1000
    )
  ),
  driver_license_number text check (
    driver_license_number is null or (
      driver_license_number = btrim(driver_license_number, E' \t\n\r\f\013')
      and length(driver_license_number) between 1 and 80
    )
  ),
  notes text check (
    notes is null or (
      notes = btrim(notes, E' \t\n\r\f\013')
      and length(notes) between 1 and 2000
    )
  ),
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  registration_number text not null,
  vehicle_type text not null check (
    vehicle_type = btrim(vehicle_type, E' \t\n\r\f\013')
    and length(vehicle_type) between 1 and 80
  ),
  make text check (
    make is null or (make = btrim(make, E' \t\n\r\f\013') and length(make) between 1 and 80)
  ),
  model text check (
    model is null or (model = btrim(model, E' \t\n\r\f\013') and length(model) between 1 and 80)
  ),
  colour text check (
    colour is null or (colour = btrim(colour, E' \t\n\r\f\013') and length(colour) between 1 and 60)
  ),
  offender_id uuid references public.offenders (id) on delete restrict,
  notes text check (
    notes is null or (
      notes = btrim(notes, E' \t\n\r\f\013')
      and length(notes) between 1 and 2000
    )
  ),
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicles_registration_number_canonical check (
    length(registration_number) between 1 and 32
    and registration_number !~ '[[:cntrl:]]'
    and registration_number = upper(regexp_replace(registration_number, E'[ \t\n\r\f\013]+', '', 'g'))
  ),
  constraint vehicles_registration_number_unique unique (registration_number)
);

comment on column public.vehicles.offender_id is
  'Optional current registry association. A future ticket must store its selected offender independently.';

create index offenders_full_name_search_index on public.offenders (lower(full_name));
create index offenders_phone_search_index on public.offenders (phone);
create index offenders_driver_license_search_index on public.offenders (driver_license_number);
create index offenders_created_by_index on public.offenders (created_by);
create index vehicles_offender_id_index on public.vehicles (offender_id);
create index vehicles_created_by_index on public.vehicles (created_by);

create function public.set_offender_audit_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.full_name = btrim(new.full_name, E' \t\n\r\f\013');
  new.phone = nullif(btrim(new.phone, E' \t\n\r\f\013'), '');
  new.address = nullif(btrim(new.address, E' \t\n\r\f\013'), '');
  new.driver_license_number = nullif(btrim(new.driver_license_number, E' \t\n\r\f\013'), '');
  new.notes = nullif(btrim(new.notes, E' \t\n\r\f\013'), '');

  if tg_op = 'INSERT' then
    new.created_by = (select auth.uid());
    new.created_at = now();
  else
    new.created_by = old.created_by;
    new.created_at = old.created_at;
  end if;

  new.updated_by = (select auth.uid());
  new.updated_at = now();
  return new;
end;
$$;

create trigger offenders_set_audit_metadata
before insert or update on public.offenders
for each row
execute function public.set_offender_audit_metadata();

revoke all on function public.set_offender_audit_metadata() from public, anon, authenticated;

create function public.set_vehicle_audit_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.registration_number = upper(regexp_replace(new.registration_number, E'[ \t\n\r\f\013]+', '', 'g'));
  new.vehicle_type = btrim(new.vehicle_type, E' \t\n\r\f\013');
  new.make = nullif(btrim(new.make, E' \t\n\r\f\013'), '');
  new.model = nullif(btrim(new.model, E' \t\n\r\f\013'), '');
  new.colour = nullif(btrim(new.colour, E' \t\n\r\f\013'), '');
  new.notes = nullif(btrim(new.notes, E' \t\n\r\f\013'), '');

  if tg_op = 'INSERT' then
    new.created_by = (select auth.uid());
    new.created_at = now();
  else
    new.created_by = old.created_by;
    new.created_at = old.created_at;
  end if;

  new.updated_by = (select auth.uid());
  new.updated_at = now();
  return new;
end;
$$;

create trigger vehicles_set_audit_metadata
before insert or update on public.vehicles
for each row
execute function public.set_vehicle_audit_metadata();

revoke all on function public.set_vehicle_audit_metadata() from public, anon, authenticated;

alter table public.offenders enable row level security;
alter table public.vehicles enable row level security;

revoke all on table public.offenders from public, anon, authenticated;
revoke all on table public.vehicles from public, anon, authenticated;
grant select on table public.offenders, public.vehicles to authenticated;
grant insert (full_name, phone, address, driver_license_number, notes)
  on table public.offenders to authenticated;
grant update (full_name, phone, address, driver_license_number, notes)
  on table public.offenders to authenticated;
grant insert (registration_number, vehicle_type, make, model, colour, offender_id, notes)
  on table public.vehicles to authenticated;
grant update (registration_number, vehicle_type, make, model, colour, offender_id, notes)
  on table public.vehicles to authenticated;
revoke all on table public.offenders, public.vehicles from service_role;

create policy offenders_select_active_registry_users
on public.offenders
for select
to authenticated
using (
  (select public.is_active_administrator())
  or (select public.is_active_traffic_officer())
);

create policy offenders_insert_active_registry_users
on public.offenders
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and (
    (select public.is_active_administrator())
    or (select public.is_active_traffic_officer())
  )
);

create policy offenders_update_administrator_or_creator
on public.offenders
for update
to authenticated
using (
  (select public.is_active_administrator())
  or (
    (select public.is_active_traffic_officer())
    and created_by = (select auth.uid())
  )
)
with check (
  (select public.is_active_administrator())
  or (
    (select public.is_active_traffic_officer())
    and created_by = (select auth.uid())
  )
);

create policy vehicles_select_active_registry_users
on public.vehicles
for select
to authenticated
using (
  (select public.is_active_administrator())
  or (select public.is_active_traffic_officer())
);

create policy vehicles_insert_active_registry_users
on public.vehicles
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and (
    (select public.is_active_administrator())
    or (select public.is_active_traffic_officer())
  )
);

create policy vehicles_update_administrator_or_creator
on public.vehicles
for update
to authenticated
using (
  (select public.is_active_administrator())
  or (
    (select public.is_active_traffic_officer())
    and created_by = (select auth.uid())
  )
)
with check (
  (select public.is_active_administrator())
  or (
    (select public.is_active_traffic_officer())
    and created_by = (select auth.uid())
  )
);
