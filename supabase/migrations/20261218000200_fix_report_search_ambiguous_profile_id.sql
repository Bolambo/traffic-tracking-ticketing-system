begin;

-- Both search RPCs return an OUT column named `id`. Qualify the profile
-- authorization lookup so `id` resolves to profiles.id, not the PL/pgSQL
-- output variable. Keep each RPC signature and query behavior unchanged.
create or replace function public.search_ticket_report(
  p_start timestamptz default null, p_end timestamptz default null, p_officer_id uuid default null,
  p_violation_id uuid default null, p_status public.ticket_status default null, p_search text default null,
  p_page integer default 1, p_page_size integer default 20
)
returns table(id uuid, ticket_reference text, violation_type_id uuid, violation_name_snapshot text, fine_amount_snapshot numeric,
  offender_name text, vehicle_registration_number text, road_name text, issuing_officer_id uuid, issuing_officer_name text,
  issued_at timestamptz, occurred_at timestamptz, status public.ticket_status, total_count bigint)
language plpgsql stable security definer set search_path = ''
as $$
declare v_role public.app_role;
begin
  select profile.role into v_role
  from public.profiles as profile
  where profile.id = (select auth.uid()) and profile.is_active;
  if v_role is null or v_role not in ('administrator'::public.app_role, 'traffic_officer'::public.app_role, 'finance_officer'::public.app_role) then
    raise exception 'Ticket reports are unavailable for this account.' using errcode = '42501';
  end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid report date range.' using errcode = '22023'; end if;
  if coalesce(p_page,0) < 1 or coalesce(p_page_size,0) not between 1 and 50 then raise exception 'Invalid report page.' using errcode = '22023'; end if;
  return query with filtered as (
    select ticket.id, ticket.ticket_reference, ticket.violation_type_id, ticket.violation_name_snapshot,
      ticket.fine_amount_snapshot, offender.full_name as offender_name, vehicle.registration_number as vehicle_registration_number,
      road.name as road_name, ticket.issuing_officer_id, profile.full_name as issuing_officer_name,
      ticket.issued_at, ticket.occurred_at, ticket.status
    from public.tickets ticket join public.offenders offender on offender.id = ticket.offender_id
    join public.vehicles vehicle on vehicle.id = ticket.vehicle_id
    left join public.roads road on road.id = ticket.road_id
    join public.profiles profile on profile.id = ticket.issuing_officer_id
    where (p_start is null or ticket.issued_at >= p_start) and (p_end is null or ticket.issued_at < p_end)
      and (p_officer_id is null or ticket.issuing_officer_id = p_officer_id)
      and (p_violation_id is null or ticket.violation_type_id = p_violation_id)
      and (p_status is null or ticket.status = p_status)
      and (p_search is null or ticket.ticket_reference ilike '%' || p_search || '%'
        or offender.full_name ilike '%' || p_search || '%' or vehicle.registration_number ilike '%' || p_search || '%')
  ), counted as (select count(*)::bigint n from filtered)
  select filtered.*, counted.n from filtered cross join counted
  order by filtered.issued_at desc, filtered.id desc offset (p_page - 1) * p_page_size limit p_page_size;
end;
$$;

create or replace function public.search_payment_report(
  p_start timestamptz default null, p_end timestamptz default null, p_officer_id uuid default null,
  p_violation_id uuid default null, p_status public.ticket_status default null, p_method public.payment_method default null,
  p_page integer default 1, p_page_size integer default 20
)
returns table(id uuid, payment_reference text, receipt_reference text, ticket_id uuid, ticket_reference text,
  violation_name_snapshot text, amount numeric, method public.payment_method, recorded_by uuid, recorder_name text,
  paid_at timestamptz, ticket_status public.ticket_status, total_count bigint)
language plpgsql stable security definer set search_path = ''
as $$
declare v_role public.app_role;
begin
  select profile.role into v_role
  from public.profiles as profile
  where profile.id = (select auth.uid()) and profile.is_active;
  if v_role is null or v_role not in ('administrator'::public.app_role, 'finance_officer'::public.app_role) then
    raise exception 'Payment reports are unavailable for this account.' using errcode = '42501';
  end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid report date range.' using errcode = '22023'; end if;
  if coalesce(p_page,0) < 1 or coalesce(p_page_size,0) not between 1 and 50 then raise exception 'Invalid report page.' using errcode = '22023'; end if;
  return query with filtered as (
    select payment.id, payment.payment_reference, payment.receipt_reference, payment.ticket_id, ticket.ticket_reference,
      ticket.violation_name_snapshot, payment.amount, payment.method, payment.recorded_by, profile.full_name as recorder_name,
      payment.paid_at, ticket.status as ticket_status
    from public.payments payment join public.tickets ticket on ticket.id = payment.ticket_id
    join public.profiles profile on profile.id = payment.recorded_by
    where (p_start is null or payment.paid_at >= p_start) and (p_end is null or payment.paid_at < p_end)
      and (p_officer_id is null or payment.recorded_by = p_officer_id)
      and (p_violation_id is null or ticket.violation_type_id = p_violation_id)
      and (p_status is null or ticket.status = p_status) and (p_method is null or payment.method = p_method)
  ), counted as (select count(*)::bigint n from filtered)
  select filtered.*, counted.n from filtered cross join counted
  order by filtered.paid_at desc, filtered.id desc offset (p_page - 1) * p_page_size limit p_page_size;
end;
$$;

commit;
