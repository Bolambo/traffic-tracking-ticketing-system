create table public.violation_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  fine_amount numeric(12, 2) not null,
  is_active boolean not null default true,
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint violation_types_name_valid check (
    name = btrim(name, E' \t\n\r\f\013')
    and length(name) between 1 and 120
    and name !~ '[[:cntrl:]]'
  ),
  constraint violation_types_description_valid check (
    description is null or (
      description = btrim(description, E' \t\n\r\f\013')
      and length(description) between 1 and 2000
    )
  ),
  constraint violation_types_fine_amount_nonnegative check (fine_amount >= 0)
);

comment on table public.violation_types is
  'Administrator-managed violation categories and NGN fine values. Fine changes apply to future tickets only.';

comment on column public.violation_types.fine_amount is
  'Configured NGN amount. A ticket created later must preserve its own name and amount snapshots.';

create unique index violation_types_name_case_insensitive_unique
  on public.violation_types (lower(name));

create index violation_types_active_name_index
  on public.violation_types (is_active, lower(name));

create function public.set_violation_type_audit_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = btrim(new.name, E' \t\n\r\f\013');
  new.description = nullif(btrim(new.description, E' \t\n\r\f\013'), '');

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

create trigger violation_types_set_audit_metadata
before insert or update on public.violation_types
for each row
execute function public.set_violation_type_audit_metadata();

revoke all on function public.set_violation_type_audit_metadata() from public, anon, authenticated, service_role;

alter table public.violation_types enable row level security;

revoke all on table public.violation_types from public, anon, authenticated, service_role;
grant select on table public.violation_types to authenticated;
grant insert (name, description, fine_amount)
  on table public.violation_types to authenticated;
grant update (name, description, fine_amount, is_active)
  on table public.violation_types to authenticated;

create policy violation_types_select_active_administrator
on public.violation_types
for select
to authenticated
using ((select public.is_active_administrator()));

create policy violation_types_insert_active_administrator
on public.violation_types
for insert
to authenticated
with check ((select public.is_active_administrator()));

create policy violation_types_update_active_administrator
on public.violation_types
for update
to authenticated
using ((select public.is_active_administrator()))
with check ((select public.is_active_administrator()));
