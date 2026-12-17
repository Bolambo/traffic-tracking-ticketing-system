-- Narrow, role-checked reads required by the Phase 7 ticket interface.
-- Existing table RLS and grants remain unchanged.

create function public.get_active_ticket_violations(p_search text default null)
returns table (
  id uuid,
  name text,
  description text,
  fine_amount numeric(12, 2)
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_search text := nullif(btrim(p_search), '');
begin
  if v_actor_id is null or not exists (
    select 1 from public.profiles as profile
    where profile.id = v_actor_id
      and profile.is_active
      and profile.role in ('administrator'::public.app_role, 'traffic_officer'::public.app_role)
  ) then
    raise exception 'An active Administrator or Traffic Officer account is required.' using errcode = '42501';
  end if;

  if length(v_search) > 120 then
    raise exception 'Violation search must be 120 characters or fewer.' using errcode = '22023';
  end if;

  return query
  select violation.id, violation.name, violation.description, violation.fine_amount
  from public.violation_types as violation
  where violation.is_active
    and (v_search is null or strpos(lower(violation.name), lower(v_search)) > 0)
  order by violation.name asc, violation.id asc
  limit 50;
end;
$$;

revoke all on function public.get_active_ticket_violations(text) from public, anon, authenticated, service_role;
grant execute on function public.get_active_ticket_violations(text) to authenticated;

create function public.search_traffic_tickets(
  p_search text default null,
  p_status public.ticket_status default null,
  p_vehicle_id uuid default null,
  p_offender_id uuid default null,
  p_ticket_id uuid default null,
  p_page integer default 1,
  p_page_size integer default 20
)
returns table (
  id uuid,
  ticket_reference text,
  offender_id uuid,
  offender_name text,
  offender_driver_license_number text,
  vehicle_id uuid,
  vehicle_registration_number text,
  vehicle_type text,
  vehicle_make text,
  vehicle_model text,
  vehicle_colour text,
  violation_type_id uuid,
  violation_name_snapshot text,
  fine_amount_snapshot numeric(12, 2),
  road_id uuid,
  road_name text,
  road_code text,
  road_area text,
  occurred_at timestamptz,
  description text,
  status public.ticket_status,
  issuing_officer_id uuid,
  issuing_officer_name text,
  issued_at timestamptz,
  cancellation_reason text,
  cancelled_by uuid,
  cancelled_by_name text,
  cancelled_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_search text := nullif(btrim(p_search), '');
begin
  if v_actor_id is null or not exists (
    select 1 from public.profiles as profile
    where profile.id = v_actor_id
      and profile.is_active
      and profile.role in (
        'administrator'::public.app_role,
        'traffic_officer'::public.app_role,
        'finance_officer'::public.app_role
      )
  ) then
    raise exception 'An active Oscar account is required to view tickets.' using errcode = '42501';
  end if;

  if length(v_search) > 120 or p_page is null or p_page not between 1 and 100000
    or p_page_size is null or p_page_size not between 1 and 50 then
    raise exception 'The ticket search or page request is invalid.' using errcode = '22023';
  end if;

  return query
  select
    ticket.id,
    ticket.ticket_reference,
    offender.id,
    offender.full_name,
    offender.driver_license_number,
    vehicle.id,
    vehicle.registration_number,
    vehicle.vehicle_type,
    vehicle.make,
    vehicle.model,
    vehicle.colour,
    ticket.violation_type_id,
    ticket.violation_name_snapshot,
    ticket.fine_amount_snapshot,
    road.id,
    road.name,
    road.road_code,
    road.area,
    ticket.occurred_at,
    ticket.description,
    ticket.status,
    ticket.issuing_officer_id,
    coalesce(issuer.full_name, 'Unavailable'),
    ticket.issued_at,
    ticket.cancellation_reason,
    ticket.cancelled_by,
    cancellation_actor.full_name,
    ticket.cancelled_at,
    count(*) over ()
  from public.tickets as ticket
  join public.offenders as offender on offender.id = ticket.offender_id
  join public.vehicles as vehicle on vehicle.id = ticket.vehicle_id
  left join public.roads as road on road.id = ticket.road_id
  left join public.profiles as issuer on issuer.id = ticket.issuing_officer_id
  left join public.profiles as cancellation_actor on cancellation_actor.id = ticket.cancelled_by
  where (p_status is null or ticket.status = p_status)
    and (p_vehicle_id is null or ticket.vehicle_id = p_vehicle_id)
    and (p_offender_id is null or ticket.offender_id = p_offender_id)
    and (p_ticket_id is null or ticket.id = p_ticket_id)
    and (v_search is null or
      strpos(lower(ticket.ticket_reference || ' ' || offender.full_name || ' ' || vehicle.registration_number), lower(v_search)) > 0)
  order by ticket.issued_at desc, ticket.id desc
  limit p_page_size
  offset ((p_page - 1) * p_page_size);
end;
$$;

revoke all on function public.search_traffic_tickets(text, public.ticket_status, uuid, uuid, uuid, integer, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.search_traffic_tickets(text, public.ticket_status, uuid, uuid, uuid, integer, integer)
  to authenticated;

notify pgrst, 'reload schema';
