create type public.ticket_status as enum (
  'unpaid',
  'paid',
  'cancelled'
);

create sequence public.ticket_reference_sequence
  as bigint
  start with 1
  increment by 1
  no minvalue
  no maxvalue
  no cycle;

revoke all on sequence public.ticket_reference_sequence from public, anon, authenticated, service_role;

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_reference text not null unique,
  offender_id uuid not null,
  vehicle_id uuid not null,
  violation_type_id uuid not null,
  violation_name_snapshot text not null,
  fine_amount_snapshot numeric(12, 2) not null,
  road_id uuid,
  occurred_at timestamptz not null,
  description text not null,
  status public.ticket_status not null default 'unpaid',
  issuing_officer_id uuid not null references auth.users (id) on delete restrict,
  issued_at timestamptz not null,
  cancellation_reason text,
  cancelled_by uuid references auth.users (id) on delete restrict,
  cancelled_at timestamptz,
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  constraint tickets_offender_id_fkey foreign key (offender_id)
    references public.offenders (id) on delete restrict,
  constraint tickets_vehicle_id_fkey foreign key (vehicle_id)
    references public.vehicles (id) on delete restrict,
  constraint tickets_violation_type_id_fkey foreign key (violation_type_id)
    references public.violation_types (id) on delete restrict,
  constraint tickets_road_id_fkey foreign key (road_id)
    references public.roads (id) on delete restrict,
  constraint tickets_reference_format check (
    ticket_reference ~ '^OSCAR-[0-9]{8}-[1-9][0-9]*$'
  ),
  constraint tickets_violation_name_snapshot_valid check (
    violation_name_snapshot = btrim(violation_name_snapshot, E' \t\n\r\f\013')
    and length(violation_name_snapshot) between 1 and 120
    and violation_name_snapshot !~ '[[:cntrl:]]'
  ),
  constraint tickets_fine_amount_snapshot_nonnegative check (fine_amount_snapshot >= 0),
  constraint tickets_description_valid check (
    description = btrim(description, E' \t\n\r\f\013')
    and length(description) between 1 and 2000
  ),
  constraint tickets_cancellation_fields_match_status check (
    (
      status = 'cancelled'
      and cancellation_reason is not null
      and cancellation_reason = btrim(cancellation_reason, E' \t\n\r\f\013')
      and length(cancellation_reason) between 1 and 2000
      and cancelled_by is not null
      and cancelled_at is not null
    )
    or (
      status <> 'cancelled'
      and cancellation_reason is null
      and cancelled_by is null
      and cancelled_at is null
    )
  )
);

comment on table public.tickets is
  'Issued traffic tickets. Ticket content and fine snapshots are immutable; permitted status changes are performed by database functions.';

comment on column public.tickets.ticket_reference is
  'Owner-approved D-045 format: database-generated immutable OSCAR-YYYYMMDD-sequence, with the date in UTC. Sequence gaps may occur after a rolled-back issuance.';

comment on column public.tickets.offender_id is
  'The offender explicitly selected for this ticket; it is never inferred from vehicles.offender_id.';

comment on column public.tickets.violation_name_snapshot is
  'Violation name copied from the active category at issuance and preserved if the category later changes.';

comment on column public.tickets.fine_amount_snapshot is
  'Exact NGN fine copied from the active category at issuance and preserved if the category later changes.';

create index tickets_issued_at_index on public.tickets (issued_at desc, id desc);
create index tickets_status_issued_at_index on public.tickets (status, issued_at desc, id desc);
create index tickets_offender_issued_at_index on public.tickets (offender_id, issued_at desc);
create index tickets_vehicle_issued_at_index on public.tickets (vehicle_id, issued_at desc);
create index tickets_violation_type_issued_at_index on public.tickets (violation_type_id, issued_at desc);
create index tickets_road_issued_at_index on public.tickets (road_id, issued_at desc);
create index tickets_issuing_officer_issued_at_index on public.tickets (issuing_officer_id, issued_at desc);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users (id) on delete restrict,
  action text not null check (
    action = btrim(action, E' \t\n\r\f\013')
    and length(action) between 1 and 80
  ),
  entity_type text not null check (
    entity_type = btrim(entity_type, E' \t\n\r\f\013')
    and length(entity_type) between 1 and 60
  ),
  entity_id uuid not null,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  occurred_at timestamptz not null
);

comment on table public.activity_logs is
  'Append-only audit events. This migration records ticket issuance and cancellation; later approved work may record other project events.';

create index activity_logs_entity_history_index
  on public.activity_logs (entity_type, entity_id, occurred_at desc, id desc);
create index activity_logs_actor_history_index
  on public.activity_logs (actor_id, occurred_at desc, id desc);

create function public.protect_ticket_integrity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Issued tickets cannot be deleted.' using errcode = '42501';
  end if;

  if new.id is distinct from old.id
    or new.ticket_reference is distinct from old.ticket_reference
    or new.offender_id is distinct from old.offender_id
    or new.vehicle_id is distinct from old.vehicle_id
    or new.violation_type_id is distinct from old.violation_type_id
    or new.violation_name_snapshot is distinct from old.violation_name_snapshot
    or new.fine_amount_snapshot is distinct from old.fine_amount_snapshot
    or new.road_id is distinct from old.road_id
    or new.occurred_at is distinct from old.occurred_at
    or new.description is distinct from old.description
    or new.issuing_officer_id is distinct from old.issuing_officer_id
    or new.issued_at is distinct from old.issued_at
    or new.created_by is distinct from old.created_by
    or new.created_at is distinct from old.created_at then
    raise exception 'Issued ticket details and snapshots are immutable.' using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if old.status not in ('unpaid', 'paid') or new.status <> 'cancelled' then
      raise exception 'This ticket status transition is not available.' using errcode = '42501';
    end if;
    if not (select public.is_active_administrator()) then
      raise exception 'Only an active Administrator can cancel a ticket.' using errcode = '42501';
    end if;
  end if;

  if new.status = 'cancelled' then
    if nullif(btrim(new.cancellation_reason, E' \t\n\r\f\013'), '') is null
      or length(btrim(new.cancellation_reason, E' \t\n\r\f\013')) > 2000
      or new.cancelled_by is distinct from (select auth.uid())
      or new.cancelled_at is null
      or not (select public.is_active_administrator()) then
      raise exception 'Ticket cancellation requires an active Administrator, a reason, and server-set identity and time.'
        using errcode = '42501';
    end if;
    new.cancellation_reason := btrim(new.cancellation_reason, E' \t\n\r\f\013');
  elsif new.cancellation_reason is not null or new.cancelled_by is not null or new.cancelled_at is not null then
    raise exception 'Cancellation details are valid only for a cancelled ticket.' using errcode = '23514';
  end if;

  if old.status = 'cancelled'
    and (new.cancellation_reason is distinct from old.cancellation_reason
      or new.cancelled_by is distinct from old.cancelled_by
      or new.cancelled_at is distinct from old.cancelled_at) then
    raise exception 'Ticket cancellation history is immutable.' using errcode = '42501';
  end if;

  new.updated_by := (select auth.uid());
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger tickets_protect_integrity
before update or delete on public.tickets
for each row
execute function public.protect_ticket_integrity();

revoke all on function public.protect_ticket_integrity() from public, anon, authenticated, service_role;

create function public.prevent_activity_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Audit records are append-only.' using errcode = '42501';
end;
$$;

create trigger activity_logs_prevent_mutation
before update or delete on public.activity_logs
for each row
execute function public.prevent_activity_log_mutation();

revoke all on function public.prevent_activity_log_mutation() from public, anon, authenticated, service_role;

create function public.issue_traffic_ticket(
  p_offender_id uuid,
  p_vehicle_id uuid,
  p_violation_type_id uuid,
  p_road_id uuid,
  p_occurred_at timestamptz,
  p_description text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_ticket_id uuid;
  v_ticket_reference text;
  v_violation_name text;
  v_fine_amount numeric(12, 2);
  v_issued_at timestamptz;
begin
  if v_actor_id is null then
    raise exception 'An active Administrator or Traffic Officer account is required to issue a ticket.'
      using errcode = '42501';
  end if;

  perform profile.id
  from public.profiles as profile
  where profile.id = v_actor_id
    and profile.is_active
    and profile.role in ('administrator'::public.app_role, 'traffic_officer'::public.app_role)
  for share;
  if not found then
    raise exception 'An active Administrator or Traffic Officer account is required to issue a ticket.'
      using errcode = '42501';
  end if;

  if p_offender_id is null or p_vehicle_id is null or p_violation_type_id is null
    or p_occurred_at is null or p_description is null
    or length(btrim(p_description, E' \t\n\r\f\013')) not between 1 and 2000 then
    raise exception 'Select an offender, vehicle and violation, and provide the occurrence time and a description of 1 to 2,000 characters.'
      using errcode = '22023';
  end if;

  perform 1 from public.offenders as offender
  where offender.id = p_offender_id
  for key share;
  if not found then
    raise exception 'The selected offender does not exist.' using errcode = '23503';
  end if;

  perform 1 from public.vehicles as vehicle
  where vehicle.id = p_vehicle_id
  for key share;
  if not found then
    raise exception 'The selected vehicle does not exist.' using errcode = '23503';
  end if;

  select violation.name, violation.fine_amount
  into v_violation_name, v_fine_amount
  from public.violation_types as violation
  where violation.id = p_violation_type_id
    and violation.is_active
  for share;
  if not found then
    raise exception 'The selected violation category does not exist or is inactive.' using errcode = '23503';
  end if;

  if p_road_id is not null then
    perform 1 from public.roads as road
    where road.id = p_road_id
      and road.is_active
    for share;
    if not found then
      raise exception 'The selected road does not exist or is inactive.' using errcode = '23503';
    end if;
  end if;

  v_issued_at := clock_timestamp();
  v_ticket_reference := 'OSCAR-'
    || to_char(v_issued_at at time zone 'UTC', 'YYYYMMDD')
    || '-'
    || nextval('public.ticket_reference_sequence'::regclass)::text;

  insert into public.tickets (
    ticket_reference,
    offender_id,
    vehicle_id,
    violation_type_id,
    violation_name_snapshot,
    fine_amount_snapshot,
    road_id,
    occurred_at,
    description,
    status,
    issuing_officer_id,
    issued_at,
    created_by,
    updated_by,
    created_at,
    updated_at
  ) values (
    v_ticket_reference,
    p_offender_id,
    p_vehicle_id,
    p_violation_type_id,
    v_violation_name,
    v_fine_amount,
    p_road_id,
    p_occurred_at,
    btrim(p_description, E' \t\n\r\f\013'),
    'unpaid',
    v_actor_id,
    v_issued_at,
    v_actor_id,
    v_actor_id,
    v_issued_at,
    v_issued_at
  )
  returning id into v_ticket_id;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, details, occurred_at)
  values (
    v_actor_id,
    'ticket_issued',
    'ticket',
    v_ticket_id,
    jsonb_build_object(
      'ticket_reference', v_ticket_reference,
      'offender_id', p_offender_id,
      'vehicle_id', p_vehicle_id,
      'violation_type_id', p_violation_type_id,
      'violation_name_snapshot', v_violation_name,
      'fine_amount_snapshot', v_fine_amount,
      'road_id', p_road_id,
      'occurred_at', p_occurred_at
    ),
    v_issued_at
  );

  return v_ticket_id;
end;
$$;

revoke all on function public.issue_traffic_ticket(uuid, uuid, uuid, uuid, timestamptz, text)
  from public, anon, authenticated, service_role;
grant execute on function public.issue_traffic_ticket(uuid, uuid, uuid, uuid, timestamptz, text)
  to authenticated;

create function public.cancel_traffic_ticket(
  p_ticket_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_ticket_reference text;
  v_status public.ticket_status;
  v_reason text;
  v_cancelled_at timestamptz;
begin
  if v_actor_id is null then
    raise exception 'Only an active Administrator can cancel a ticket.' using errcode = '42501';
  end if;

  perform profile.id
  from public.profiles as profile
  where profile.id = v_actor_id
    and profile.role = 'administrator'::public.app_role
    and profile.is_active
  for share;
  if not found then
    raise exception 'Only an active Administrator can cancel a ticket.' using errcode = '42501';
  end if;

  v_reason := nullif(btrim(p_reason, E' \t\n\r\f\013'), '');
  if v_reason is null or length(v_reason) > 2000 then
    raise exception 'A cancellation reason of 1 to 2,000 characters is required.' using errcode = '22023';
  end if;

  select ticket.ticket_reference, ticket.status
  into v_ticket_reference, v_status
  from public.tickets as ticket
  where ticket.id = p_ticket_id
  for update;
  if not found then
    raise exception 'The selected ticket does not exist.' using errcode = '23503';
  end if;
  if v_status = 'cancelled' then
    raise exception 'The selected ticket is already cancelled.' using errcode = '55000';
  end if;

  v_cancelled_at := clock_timestamp();

  update public.tickets
  set status = 'cancelled',
      cancellation_reason = v_reason,
      cancelled_by = v_actor_id,
      cancelled_at = v_cancelled_at
  where id = p_ticket_id;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, details, occurred_at)
  values (
    v_actor_id,
    'ticket_cancelled',
    'ticket',
    p_ticket_id,
    jsonb_build_object(
      'ticket_reference', v_ticket_reference,
      'previous_status', v_status,
      'new_status', 'cancelled',
      'cancellation_reason', v_reason
    ),
    v_cancelled_at
  );
end;
$$;

revoke all on function public.cancel_traffic_ticket(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.cancel_traffic_ticket(uuid, text) to authenticated;

alter table public.tickets enable row level security;
alter table public.activity_logs enable row level security;

revoke all on table public.tickets, public.activity_logs from public, anon, authenticated, service_role;
grant select on table public.tickets to authenticated;

create policy tickets_select_active_profiles
on public.tickets
for select
to authenticated
using ((select public.has_active_profile()));
