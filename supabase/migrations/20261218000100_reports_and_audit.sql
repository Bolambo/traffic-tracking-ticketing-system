begin;

-- Phase 9 extends the existing append-only log. It does not replace prior events.
create index activity_logs_action_history_index
  on public.activity_logs (action, occurred_at desc, id desc);

create function public.capture_phase9_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_action text;
  v_entity_type text;
  v_entity_id uuid;
  v_details jsonb := '{}'::jsonb;
  v_changed text[] := array[]::text[];
begin
  if v_actor is null then
    raise exception 'An authenticated actor is required for an audited operation.' using errcode = '42501';
  end if;

  if tg_table_name = 'traffic_settings' then
    v_entity_id := '00000000-0000-4000-8000-000000000001'::uuid;
  else
    v_entity_id := case when tg_op = 'DELETE' then old.id else new.id end;
  end if;
  v_entity_type := case tg_table_name
    when 'traffic_reports' then 'traffic_report'
    when 'traffic_incidents' then 'incident'
    when 'traffic_settings' then 'traffic_settings'
    when 'violation_types' then 'violation_type'
    when 'vehicles' then 'vehicle'
    when 'offenders' then 'offender'
    else 'road'
  end;

  if tg_table_name = 'roads' then
    v_action := case when tg_op = 'INSERT' then 'road_created'
      when new.is_active is distinct from old.is_active and new.is_active then 'road_activated'
      when new.is_active is distinct from old.is_active then 'road_deactivated' else 'road_updated' end;
    v_details := jsonb_build_object('road_code', case when tg_op = 'DELETE' then old.road_code else new.road_code end);
  elsif tg_table_name = 'traffic_reports' then
    v_action := 'traffic_report_submitted';
    v_details := jsonb_build_object('road_id', new.road_id, 'condition', new.condition, 'submitted_at', new.submitted_at);
  elsif tg_table_name = 'traffic_incidents' then
    if tg_op = 'INSERT' then
      v_action := 'incident_created';
      v_details := jsonb_build_object('road_id', new.road_id, 'incident_type', new.incident_type, 'reported_at', new.reported_at);
    elsif new.status is distinct from old.status and new.status = 'resolved' then
      v_action := 'incident_resolved';
      v_details := jsonb_build_object('road_id', new.road_id, 'incident_type', new.incident_type, 'resolved_at', new.resolved_at);
    else
      return new;
    end if;
  elsif tg_table_name = 'vehicles' then
    v_action := case when tg_op = 'INSERT' then 'vehicle_registered' else 'vehicle_updated' end;
    if tg_op = 'UPDATE' then
      if new.registration_number is distinct from old.registration_number then v_changed := array_append(v_changed, 'registration_number'); end if;
      if new.vehicle_type is distinct from old.vehicle_type then v_changed := array_append(v_changed, 'vehicle_type'); end if;
      if new.make is distinct from old.make then v_changed := array_append(v_changed, 'make'); end if;
      if new.model is distinct from old.model then v_changed := array_append(v_changed, 'model'); end if;
      if new.colour is distinct from old.colour then v_changed := array_append(v_changed, 'colour'); end if;
      if new.offender_id is distinct from old.offender_id then v_changed := array_append(v_changed, 'offender_id'); end if;
      if new.notes is distinct from old.notes then v_changed := array_append(v_changed, 'notes'); end if;
    end if;
    v_details := jsonb_build_object('changed_fields', v_changed);
  elsif tg_table_name = 'offenders' then
    v_action := case when tg_op = 'INSERT' then 'offender_registered' else 'offender_updated' end;
    if tg_op = 'UPDATE' then
      if new.full_name is distinct from old.full_name then v_changed := array_append(v_changed, 'full_name'); end if;
      if new.phone is distinct from old.phone then v_changed := array_append(v_changed, 'phone'); end if;
      if new.address is distinct from old.address then v_changed := array_append(v_changed, 'address'); end if;
      if new.driver_license_number is distinct from old.driver_license_number then v_changed := array_append(v_changed, 'driver_license_number'); end if;
      if new.notes is distinct from old.notes then v_changed := array_append(v_changed, 'notes'); end if;
    end if;
    v_details := jsonb_build_object('changed_fields', v_changed);
  elsif tg_table_name = 'violation_types' then
    v_action := case when tg_op = 'INSERT' then 'violation_created' else 'violation_updated' end;
    v_details := jsonb_build_object(
      'name', case when tg_op = 'DELETE' then old.name else new.name end,
      'fine_amount', case when tg_op = 'DELETE' then old.fine_amount else new.fine_amount end,
      'is_active', case when tg_op = 'DELETE' then old.is_active else new.is_active end
    );
  elsif tg_table_name = 'traffic_settings' then
    v_action := 'traffic_settings_changed';
    v_details := jsonb_build_object('previous_validity_minutes', old.default_validity_minutes,
      'new_validity_minutes', new.default_validity_minutes);
  end if;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, details, occurred_at)
  values (v_actor, v_action, v_entity_type, v_entity_id, v_details, statement_timestamp());
  return new;
end;
$$;

revoke all on function public.capture_phase9_activity() from public, anon, authenticated, service_role;

create trigger roads_phase9_activity after insert or update on public.roads
  for each row execute function public.capture_phase9_activity();
create trigger traffic_reports_phase9_activity after insert on public.traffic_reports
  for each row execute function public.capture_phase9_activity();
create trigger traffic_incidents_phase9_activity after insert or update on public.traffic_incidents
  for each row execute function public.capture_phase9_activity();
create trigger vehicles_phase9_activity after insert or update on public.vehicles
  for each row execute function public.capture_phase9_activity();
create trigger offenders_phase9_activity after insert or update on public.offenders
  for each row execute function public.capture_phase9_activity();
create trigger violation_types_phase9_activity after insert or update on public.violation_types
  for each row execute function public.capture_phase9_activity();
create trigger traffic_settings_phase9_activity after update on public.traffic_settings
  for each row execute function public.capture_phase9_activity();

alter table public.profiles
  add column invitation_profile_configured_at timestamptz;

comment on column public.profiles.invitation_profile_configured_at is
  'Null only while an Auth-invited profile still requires its first administrator configuration.';

-- Preserve pending legacy invitations whose Auth profile trigger has never been followed by a profile update.
-- Mark all other existing profiles as already configured; new Auth-created profiles retain the NULL default.
alter table public.profiles disable trigger profiles_set_updated_at;
update public.profiles as profile
set invitation_profile_configured_at = coalesce(profile.updated_at, profile.created_at, statement_timestamp())
from auth.users as auth_user
where auth_user.id = profile.id
  and not (auth_user.invited_at is not null and profile.updated_at = profile.created_at);
alter table public.profiles enable trigger profiles_set_updated_at;

create function public.configure_invited_profile(
  p_user_id uuid, p_full_name text, p_email text, p_phone text, p_role public.app_role, p_is_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_id uuid;
  v_auth_email text;
  v_invited_at timestamptz;
  v_configured_at timestamptz;
  v_full_name text := btrim(p_full_name, E' \t\n\r\f\013');
  v_email text := lower(btrim(p_email, E' \t\n\r\f\013'));
  v_phone text := nullif(btrim(p_phone, E' \t\n\r\f\013'), '');
begin
  if v_actor is null or not (select public.is_active_administrator()) then
    raise exception 'Only an active Administrator can configure an invited profile.' using errcode = '42501';
  end if;
  if p_user_id = v_actor then
    raise exception 'Administrators cannot configure their own profile.' using errcode = '42501';
  end if;

  if p_user_id is null or p_role is null or p_is_active is null
    or v_full_name is null or char_length(v_full_name) not between 2 and 120
    or v_full_name ~ '[[:cntrl:]]'
    or v_email is null or char_length(v_email) > 254
    or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or (v_phone is not null and (char_length(v_phone) > 40 or v_phone ~ '[[:cntrl:]]')) then
    raise exception 'The invited profile details are invalid.' using errcode = '22023';
  end if;

  select auth_user.email, auth_user.invited_at
  into v_auth_email, v_invited_at
  from auth.users as auth_user
  where auth_user.id = p_user_id
  for update;
  if not found or v_invited_at is null or lower(v_auth_email) is distinct from v_email then
    raise exception 'Only the matching Auth invitation can be configured.' using errcode = '42501';
  end if;

  select profile.invitation_profile_configured_at
  into v_configured_at
  from public.profiles as profile
  where profile.id = p_user_id
  for update;
  if not found then
    raise exception 'The invitation profile is unavailable.' using errcode = '23503';
  end if;
  if v_configured_at is not null then
    raise exception 'The invitation profile has already been configured or is unavailable.' using errcode = '42501';
  end if;

  update public.profiles as profile
  set full_name = v_full_name,
      email = v_auth_email,
      phone = v_phone,
      role = p_role,
      is_active = p_is_active,
      invitation_profile_configured_at = statement_timestamp()
  where profile.id = p_user_id and profile.invitation_profile_configured_at is null
  returning profile.id into v_id;
  if v_id is null then raise exception 'The invitation profile has already been configured or is unavailable.' using errcode = '42501'; end if;

  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details, occurred_at)
  values (v_actor, 'account_created', 'profile', v_id,
    jsonb_build_object('role', p_role, 'is_active', p_is_active), statement_timestamp());
  return v_id;
end;
$$;

create function public.update_managed_profile(p_user_id uuid, p_role public.app_role, p_is_active boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_actor uuid := (select auth.uid()); v_before public.profiles%rowtype; v_id uuid;
begin
  if v_actor is null or not (select public.is_active_administrator()) then
    raise exception 'Only an active Administrator can update account permissions.' using errcode = '42501';
  end if;
  if p_user_id = v_actor then raise exception 'Administrators cannot change their own account permissions here.' using errcode = '42501'; end if;
  select * into v_before from public.profiles where id = p_user_id for update;
  if not found then raise exception 'The selected profile does not exist.' using errcode = '23503'; end if;
  update public.profiles set role = p_role, is_active = p_is_active where id = p_user_id returning id into v_id;
  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details, occurred_at)
  values (v_actor,
    case when v_before.is_active and not p_is_active then 'account_deactivated'
         when not v_before.is_active and p_is_active then 'account_activated'
         when v_before.role is distinct from p_role then 'account_role_changed'
         else 'account_permissions_updated' end,
    'profile', v_id,
    jsonb_build_object('previous_role', v_before.role, 'new_role', p_role,
      'previous_is_active', v_before.is_active, 'new_is_active', p_is_active), statement_timestamp());
  return v_id;
end;
$$;

revoke all on function public.configure_invited_profile(uuid,text,text,text,public.app_role,boolean) from public, anon, service_role;
revoke all on function public.update_managed_profile(uuid,public.app_role,boolean) from public, anon, service_role;
grant execute on function public.configure_invited_profile(uuid,text,text,text,public.app_role,boolean) to authenticated;
grant execute on function public.update_managed_profile(uuid,public.app_role,boolean) to authenticated;

create function public.search_traffic_observation_report(
  p_start timestamptz default null, p_end timestamptz default null, p_road_id uuid default null, p_officer_id uuid default null,
  p_condition public.traffic_condition default null, p_page integer default 1, p_page_size integer default 20
)
returns table(id uuid, road_id uuid, road_code text, road_name text, area text, condition public.traffic_condition,
  description text, reporting_officer_id uuid, reporting_officer_name text, submitted_at timestamptz,
  validity_minutes integer, expires_at timestamptz, freshness_status text, is_demo boolean, total_count bigint)
language plpgsql stable security definer set search_path = ''
as $$
declare v_role public.app_role;
begin
  select profile.role into v_role from public.profiles profile where profile.id = (select auth.uid()) and profile.is_active;
  if v_role is null or v_role not in ('administrator'::public.app_role, 'traffic_officer'::public.app_role) then
    raise exception 'Traffic reports are unavailable for this account.' using errcode = '42501';
  end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid report date range.' using errcode = '22023'; end if;
  if coalesce(p_page,0) < 1 or coalesce(p_page_size,0) not between 1 and 50 then raise exception 'Invalid report page.' using errcode = '22023'; end if;
  return query
  with filtered as (
    select report.id, report.road_id, road.road_code, road.name as road_name, road.area, report.condition,
      report.description, report.reporting_officer_id, profile.full_name as reporting_officer_name,
      report.submitted_at, report.validity_minutes, report.expires_at, report.freshness_status, report.is_demo
    from public.traffic_report_freshness report
    join public.roads road on road.id = report.road_id
    join public.profiles profile on profile.id = report.reporting_officer_id
    where (p_start is null or report.submitted_at >= p_start) and (p_end is null or report.submitted_at < p_end)
      and (p_road_id is null or report.road_id = p_road_id)
      and (p_officer_id is null or report.reporting_officer_id = p_officer_id)
      and (p_condition is null or report.condition = p_condition)
  ), counted as (select count(*)::bigint n from filtered)
  select filtered.*, counted.n from filtered cross join counted
  order by filtered.submitted_at desc, filtered.id desc
  offset (p_page - 1) * p_page_size limit p_page_size;
end;
$$;

create function public.get_traffic_observation_report_summary(
  p_start timestamptz default null, p_end timestamptz default null, p_road_id uuid default null, p_officer_id uuid default null,
  p_condition public.traffic_condition default null
)
returns table(total_reports bigint, fresh_reports bigint, becoming_outdated_reports bigint, expired_reports bigint,
  free_flowing_reports bigint, moderate_reports bigint, heavy_reports bigint, blocked_reports bigint, roads_with_reports bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id = (select auth.uid()) and is_active
    and role in ('administrator'::public.app_role, 'traffic_officer'::public.app_role)) then
    raise exception 'Traffic reports are unavailable for this account.' using errcode = '42501';
  end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid report date range.' using errcode = '22023'; end if;
  return query select count(*)::bigint,
    count(*) filter (where report.freshness_status = 'fresh')::bigint,
    count(*) filter (where report.freshness_status = 'becoming_outdated')::bigint,
    count(*) filter (where report.freshness_status = 'expired')::bigint,
    count(*) filter (where report.condition = 'free_flowing')::bigint,
    count(*) filter (where report.condition = 'moderate')::bigint,
    count(*) filter (where report.condition = 'heavy')::bigint,
    count(*) filter (where report.condition = 'blocked')::bigint,
    count(distinct report.road_id)::bigint
  from public.traffic_report_freshness report
  where (p_start is null or report.submitted_at >= p_start) and (p_end is null or report.submitted_at < p_end)
    and (p_road_id is null or report.road_id = p_road_id) and (p_officer_id is null or report.reporting_officer_id = p_officer_id)
    and (p_condition is null or report.condition = p_condition);
end;
$$;

create function public.get_incident_report_summary(
  p_start timestamptz default null, p_end timestamptz default null, p_road_id uuid default null,
  p_officer_id uuid default null, p_type public.traffic_incident_type default null, p_status public.traffic_incident_status default null
)
returns table(total_incidents bigint, active_incidents bigint, resolved_incidents bigint)
language plpgsql stable security definer set search_path = ''
as $$
declare v_role public.app_role;
begin
  select role into v_role from public.profiles where id=(select auth.uid()) and is_active;
  if v_role is null or v_role not in ('administrator'::public.app_role,'traffic_officer'::public.app_role) then
    raise exception 'Incident reports are unavailable for this account.' using errcode='42501';
  end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid report date range.' using errcode='22023'; end if;
  return query select count(*)::bigint, count(*) filter(where incident.status='active')::bigint,
    count(*) filter(where incident.status='resolved')::bigint
  from public.traffic_incidents incident
  where (v_role='administrator'::public.app_role or incident.reporting_officer_id=(select auth.uid()))
    and (p_start is null or incident.reported_at>=p_start) and (p_end is null or incident.reported_at<p_end)
    and (p_road_id is null or incident.road_id=p_road_id) and (p_officer_id is null or incident.reporting_officer_id=p_officer_id)
    and (p_type is null or incident.incident_type=p_type) and (p_status is null or incident.status=p_status);
end;
$$;

create function public.get_ticket_report_breakdown(
  p_start timestamptz default null, p_end timestamptz default null, p_officer_id uuid default null,
  p_violation_id uuid default null, p_status public.ticket_status default null
)
returns table(group_type text, group_label text, period_date date, record_count bigint, amount numeric)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id=(select auth.uid()) and is_active
    and role in ('administrator'::public.app_role,'traffic_officer'::public.app_role,'finance_officer'::public.app_role)) then
    raise exception 'Ticket reports are unavailable for this account.' using errcode='42501';
  end if;
  if p_start is not null and p_end is not null and p_start>=p_end then raise exception 'Invalid report date range.' using errcode='22023'; end if;
  return query
  select 'violation'::text, ticket.violation_name_snapshot, null::date, count(*)::bigint, coalesce(sum(ticket.fine_amount_snapshot),0)::numeric
    from public.tickets ticket where (p_start is null or ticket.issued_at>=p_start) and (p_end is null or ticket.issued_at<p_end)
      and (p_officer_id is null or ticket.issuing_officer_id=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) group by ticket.violation_name_snapshot
  union all
  select 'officer'::text, profile.full_name, null::date, count(*)::bigint, coalesce(sum(ticket.fine_amount_snapshot),0)::numeric
    from public.tickets ticket join public.profiles profile on profile.id=ticket.issuing_officer_id
    where (p_start is null or ticket.issued_at>=p_start) and (p_end is null or ticket.issued_at<p_end)
      and (p_officer_id is null or ticket.issuing_officer_id=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) group by profile.full_name
  union all
  select 'day'::text, to_char(date_trunc('day', ticket.issued_at at time zone 'Africa/Lagos'), 'DD/MM/YYYY'),
    date_trunc('day', ticket.issued_at at time zone 'Africa/Lagos')::date, count(*)::bigint, coalesce(sum(ticket.fine_amount_snapshot),0)::numeric
    from public.tickets ticket where (p_start is null or ticket.issued_at>=p_start) and (p_end is null or ticket.issued_at<p_end)
      and (p_officer_id is null or ticket.issuing_officer_id=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) group by date_trunc('day', ticket.issued_at at time zone 'Africa/Lagos');
end;
$$;

create function public.get_payment_report_breakdown(
  p_start timestamptz default null, p_end timestamptz default null, p_officer_id uuid default null,
  p_violation_id uuid default null, p_status public.ticket_status default null, p_method public.payment_method default null
)
returns table(group_type text, group_label text, period_date date, record_count bigint, amount numeric)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id=(select auth.uid()) and is_active
    and role in ('administrator'::public.app_role,'finance_officer'::public.app_role)) then
    raise exception 'Payment reports are unavailable for this account.' using errcode='42501';
  end if;
  if p_start is not null and p_end is not null and p_start>=p_end then raise exception 'Invalid report date range.' using errcode='22023'; end if;
  return query
  select 'method'::text, payment.method::text, null::date, count(*)::bigint,
    coalesce(sum(payment.amount) filter (where ticket.status<>'cancelled'),0)::numeric
    from public.payments payment join public.tickets ticket on ticket.id=payment.ticket_id
    where (p_start is null or payment.paid_at>=p_start) and (p_end is null or payment.paid_at<p_end)
      and (p_officer_id is null or payment.recorded_by=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) and (p_method is null or payment.method=p_method) group by payment.method
  union all
  select 'recorder'::text, profile.full_name, null::date, count(*)::bigint,
    coalesce(sum(payment.amount) filter (where ticket.status<>'cancelled'),0)::numeric
    from public.payments payment join public.tickets ticket on ticket.id=payment.ticket_id join public.profiles profile on profile.id=payment.recorded_by
    where (p_start is null or payment.paid_at>=p_start) and (p_end is null or payment.paid_at<p_end)
      and (p_officer_id is null or payment.recorded_by=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) and (p_method is null or payment.method=p_method) group by profile.full_name
  union all
  select 'day'::text, to_char(date_trunc('day', payment.paid_at at time zone 'Africa/Lagos'), 'DD/MM/YYYY'),
    date_trunc('day', payment.paid_at at time zone 'Africa/Lagos')::date, count(*)::bigint,
    coalesce(sum(payment.amount) filter (where ticket.status<>'cancelled'),0)::numeric
    from public.payments payment join public.tickets ticket on ticket.id=payment.ticket_id
    where (p_start is null or payment.paid_at>=p_start) and (p_end is null or payment.paid_at<p_end)
      and (p_officer_id is null or payment.recorded_by=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) and (p_method is null or payment.method=p_method)
    group by date_trunc('day', payment.paid_at at time zone 'Africa/Lagos');
end;
$$;

create function public.search_ticket_report(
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
  select role into v_role from public.profiles where id = (select auth.uid()) and is_active;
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

create function public.get_ticket_report_summary(
  p_start timestamptz default null, p_end timestamptz default null, p_officer_id uuid default null,
  p_violation_id uuid default null, p_status public.ticket_status default null
)
returns table(total_tickets bigint, unpaid_tickets bigint, paid_tickets bigint, cancelled_tickets bigint, fines_issued numeric)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id = (select auth.uid()) and is_active
    and role in ('administrator'::public.app_role, 'traffic_officer'::public.app_role, 'finance_officer'::public.app_role)) then
    raise exception 'Ticket reports are unavailable for this account.' using errcode = '42501';
  end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid report date range.' using errcode = '22023'; end if;
  return query select count(*)::bigint,
    count(*) filter(where status='unpaid')::bigint, count(*) filter(where status='paid')::bigint,
    count(*) filter(where status='cancelled')::bigint, coalesce(sum(fine_amount_snapshot),0)::numeric
  from public.tickets where (p_start is null or issued_at >= p_start) and (p_end is null or issued_at < p_end)
    and (p_officer_id is null or issuing_officer_id = p_officer_id)
    and (p_violation_id is null or violation_type_id = p_violation_id) and (p_status is null or status = p_status);
end;
$$;

create function public.search_payment_report(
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
  select role into v_role from public.profiles where id = (select auth.uid()) and is_active;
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

create function public.get_payment_report_summary(
  p_start timestamptz default null, p_end timestamptz default null, p_officer_id uuid default null, p_issuer_id uuid default null,
  p_violation_id uuid default null, p_status public.ticket_status default null, p_method public.payment_method default null
)
returns table(payment_count bigint, collected_revenue numeric, fines_issued numeric, outstanding_fines numeric)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id = (select auth.uid()) and is_active
    and role in ('administrator'::public.app_role, 'finance_officer'::public.app_role)) then
    raise exception 'Payment reports are unavailable for this account.' using errcode = '42501';
  end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid report date range.' using errcode = '22023'; end if;
  return query
  select
    (select count(*)::bigint from public.payments payment join public.tickets ticket on ticket.id=payment.ticket_id
      where (p_start is null or payment.paid_at >= p_start) and (p_end is null or payment.paid_at < p_end)
      and (p_officer_id is null or payment.recorded_by=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) and (p_method is null or payment.method=p_method)),
    (select coalesce(sum(payment.amount),0)::numeric from public.payments payment join public.tickets ticket on ticket.id=payment.ticket_id
      where ticket.status <> 'cancelled' and (p_start is null or payment.paid_at >= p_start) and (p_end is null or payment.paid_at < p_end)
      and (p_officer_id is null or payment.recorded_by=p_officer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status) and (p_method is null or payment.method=p_method)),
    (select coalesce(sum(ticket.fine_amount_snapshot),0)::numeric from public.tickets ticket
      where (p_start is null or ticket.issued_at >= p_start) and (p_end is null or ticket.issued_at < p_end)
      and (p_issuer_id is null or ticket.issuing_officer_id=p_issuer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id)
      and (p_status is null or ticket.status=p_status)),
    (select coalesce(sum(ticket.fine_amount_snapshot),0)::numeric from public.tickets ticket
      where ticket.status='unpaid' and (p_status is null or ticket.status=p_status)
      and (p_start is null or ticket.issued_at >= p_start) and (p_end is null or ticket.issued_at < p_end)
      and (p_issuer_id is null or ticket.issuing_officer_id=p_issuer_id) and (p_violation_id is null or ticket.violation_type_id=p_violation_id));
end;
$$;

create function public.get_congested_road_report(
  p_start timestamptz default null, p_end timestamptz default null, p_road_id uuid default null,
  p_officer_id uuid default null, p_condition public.traffic_condition default null
)
returns table(road_id uuid, road_code text, road_name text, heavy_or_blocked_reports bigint, latest_report_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id=(select auth.uid()) and is_active
    and role in ('administrator'::public.app_role,'traffic_officer'::public.app_role)) then
    raise exception 'Traffic reports are unavailable for this account.' using errcode='42501';
  end if;
  if p_start is not null and p_end is not null and p_start>=p_end then raise exception 'Invalid report date range.' using errcode='22023'; end if;
  return query select road.id, road.road_code, road.name, count(report.id)::bigint, max(report.submitted_at)
    from public.roads road join public.traffic_reports report on report.road_id=road.id
    where report.condition in ('heavy'::public.traffic_condition,'blocked'::public.traffic_condition)
      and (p_start is null or report.submitted_at>=p_start) and (p_end is null or report.submitted_at<p_end)
      and (p_road_id is null or report.road_id=p_road_id) and (p_officer_id is null or report.reporting_officer_id=p_officer_id)
      and (p_condition is null or report.condition=p_condition)
    group by road.id, road.road_code, road.name order by count(report.id) desc, max(report.submitted_at) desc limit 10;
end;
$$;

create function public.search_activity_logs(
  p_start timestamptz default null, p_end timestamptz default null, p_actor_id uuid default null,
  p_action text default null, p_entity_type text default null, p_entity_id uuid default null,
  p_search text default null, p_page integer default 1, p_page_size integer default 25
)
returns table(id uuid, actor_id uuid, actor_name text, actor_role public.app_role, action text,
  entity_type text, entity_id uuid, details jsonb, occurred_at timestamptz, total_count bigint)
language plpgsql stable security definer set search_path = ''
as $$
declare v_query text := nullif(left(btrim(p_search),120),'');
begin
  if not (select public.is_active_administrator()) then raise exception 'Audit history is restricted to active Administrators.' using errcode = '42501'; end if;
  if p_start is not null and p_end is not null and p_start >= p_end then raise exception 'Invalid audit date range.' using errcode = '22023'; end if;
  if coalesce(p_page,0) < 1 or coalesce(p_page_size,0) not between 1 and 100 then raise exception 'Invalid audit page.' using errcode = '22023'; end if;
  return query with filtered as (
    select log.id, log.actor_id, profile.full_name, profile.role, log.action, log.entity_type, log.entity_id, log.details, log.occurred_at
    from public.activity_logs log join public.profiles profile on profile.id=log.actor_id
    where (p_start is null or log.occurred_at>=p_start) and (p_end is null or log.occurred_at<p_end)
      and (p_actor_id is null or log.actor_id=p_actor_id) and (p_action is null or log.action=p_action)
      and (p_entity_type is null or log.entity_type=p_entity_type) and (p_entity_id is null or log.entity_id=p_entity_id)
      and (v_query is null or log.action ilike '%'||v_query||'%' or log.entity_type ilike '%'||v_query||'%'
        or log.entity_id::text ilike '%'||v_query||'%' or log.details::text ilike '%'||v_query||'%'
        or profile.full_name ilike '%'||v_query||'%')
  ), counted as (select count(*)::bigint n from filtered)
  select filtered.id, filtered.actor_id, filtered.full_name, filtered.role, filtered.action,
    filtered.entity_type, filtered.entity_id, filtered.details, filtered.occurred_at, counted.n
  from filtered cross join counted order by filtered.occurred_at desc, filtered.id desc
  offset (p_page-1)*p_page_size limit p_page_size;
end;
$$;

create function public.get_report_filter_options(p_kind text)
returns table(option_kind text, option_id uuid, option_label text)
language plpgsql stable security definer set search_path = ''
as $$
declare v_role public.app_role;
begin
  select role into v_role from public.profiles where id=(select auth.uid()) and is_active;
  if p_kind in ('traffic','incidents') then
    if v_role is null or v_role not in ('administrator'::public.app_role,'traffic_officer'::public.app_role) then
      raise exception 'These report filters are unavailable for this account.' using errcode='42501';
    end if;
    return query select 'road'::text, road.id, road.road_code || ' · ' || road.name from public.roads road order by road.name;
    if p_kind='traffic' then
      return query select 'officer'::text, profile.id, profile.full_name from public.profiles profile
        where exists(select 1 from public.traffic_reports report where report.reporting_officer_id=profile.id)
        order by profile.full_name;
    else
      return query select 'officer'::text, profile.id, profile.full_name from public.profiles profile
        where exists(select 1 from public.traffic_incidents incident where incident.reporting_officer_id=profile.id
          and (v_role='administrator'::public.app_role or incident.reporting_officer_id=(select auth.uid())))
        order by profile.full_name;
    end if;
  elsif p_kind='tickets' then
    if v_role is null or v_role not in ('administrator'::public.app_role,'traffic_officer'::public.app_role,'finance_officer'::public.app_role) then
      raise exception 'Ticket report filters are unavailable for this account.' using errcode='42501';
    end if;
    return query select 'officer'::text, profile.id, profile.full_name from public.profiles profile
      where exists(select 1 from public.tickets ticket where ticket.issuing_officer_id=profile.id) order by profile.full_name;
    return query select 'violation'::text, ticket.violation_type_id, max(ticket.violation_name_snapshot)
      from public.tickets ticket group by ticket.violation_type_id order by max(ticket.violation_name_snapshot);
  elsif p_kind='payments' then
    if v_role is null or v_role not in ('administrator'::public.app_role,'finance_officer'::public.app_role) then
      raise exception 'Payment report filters are unavailable for this account.' using errcode='42501';
    end if;
    return query select 'recorder'::text, profile.id, profile.full_name from public.profiles profile
      where exists(select 1 from public.payments payment where payment.recorded_by=profile.id) order by profile.full_name;
    return query select 'officer'::text, profile.id, profile.full_name from public.profiles profile
      where exists(select 1 from public.tickets ticket join public.payments payment on payment.ticket_id=ticket.id
        where ticket.issuing_officer_id=profile.id) order by profile.full_name;
    return query select 'violation'::text, ticket.violation_type_id, max(ticket.violation_name_snapshot)
      from public.tickets ticket join public.payments payment on payment.ticket_id=ticket.id
      group by ticket.violation_type_id order by max(ticket.violation_name_snapshot);
  elsif p_kind='audit' then
    if v_role is distinct from 'administrator'::public.app_role then
      raise exception 'Audit filters are restricted to active Administrators.' using errcode='42501';
    end if;
    return query select 'actor'::text, profile.id, profile.full_name from public.profiles profile
      where exists(select 1 from public.activity_logs log where log.actor_id=profile.id) order by profile.full_name;
  else
    raise exception 'Unknown report filter set.' using errcode='22023';
  end if;
end;
$$;

revoke all on function public.search_traffic_observation_report(timestamptz,timestamptz,uuid,uuid,public.traffic_condition,integer,integer) from public, anon, service_role;
revoke all on function public.get_traffic_observation_report_summary(timestamptz,timestamptz,uuid,uuid,public.traffic_condition) from public, anon, service_role;
revoke all on function public.get_incident_report_summary(timestamptz,timestamptz,uuid,uuid,public.traffic_incident_type,public.traffic_incident_status) from public, anon, service_role;
revoke all on function public.get_ticket_report_breakdown(timestamptz,timestamptz,uuid,uuid,public.ticket_status) from public, anon, service_role;
revoke all on function public.get_payment_report_breakdown(timestamptz,timestamptz,uuid,uuid,public.ticket_status,public.payment_method) from public, anon, service_role;
revoke all on function public.get_congested_road_report(timestamptz,timestamptz,uuid,uuid,public.traffic_condition) from public, anon, service_role;
revoke all on function public.search_ticket_report(timestamptz,timestamptz,uuid,uuid,public.ticket_status,text,integer,integer) from public, anon, service_role;
revoke all on function public.get_ticket_report_summary(timestamptz,timestamptz,uuid,uuid,public.ticket_status) from public, anon, service_role;
revoke all on function public.search_payment_report(timestamptz,timestamptz,uuid,uuid,public.ticket_status,public.payment_method,integer,integer) from public, anon, service_role;
revoke all on function public.get_payment_report_summary(timestamptz,timestamptz,uuid,uuid,uuid,public.ticket_status,public.payment_method) from public, anon, service_role;
revoke all on function public.search_activity_logs(timestamptz,timestamptz,uuid,text,text,uuid,text,integer,integer) from public, anon, service_role;
revoke all on function public.get_report_filter_options(text) from public, anon, service_role;
grant execute on function public.search_traffic_observation_report(timestamptz,timestamptz,uuid,uuid,public.traffic_condition,integer,integer) to authenticated;
grant execute on function public.get_traffic_observation_report_summary(timestamptz,timestamptz,uuid,uuid,public.traffic_condition) to authenticated;
grant execute on function public.get_incident_report_summary(timestamptz,timestamptz,uuid,uuid,public.traffic_incident_type,public.traffic_incident_status) to authenticated;
grant execute on function public.get_ticket_report_breakdown(timestamptz,timestamptz,uuid,uuid,public.ticket_status) to authenticated;
grant execute on function public.get_payment_report_breakdown(timestamptz,timestamptz,uuid,uuid,public.ticket_status,public.payment_method) to authenticated;
grant execute on function public.get_congested_road_report(timestamptz,timestamptz,uuid,uuid,public.traffic_condition) to authenticated;
grant execute on function public.search_ticket_report(timestamptz,timestamptz,uuid,uuid,public.ticket_status,text,integer,integer) to authenticated;
grant execute on function public.get_ticket_report_summary(timestamptz,timestamptz,uuid,uuid,public.ticket_status) to authenticated;
grant execute on function public.search_payment_report(timestamptz,timestamptz,uuid,uuid,public.ticket_status,public.payment_method,integer,integer) to authenticated;
grant execute on function public.get_payment_report_summary(timestamptz,timestamptz,uuid,uuid,uuid,public.ticket_status,public.payment_method) to authenticated;
grant execute on function public.search_activity_logs(timestamptz,timestamptz,uuid,text,text,uuid,text,integer,integer) to authenticated;
grant execute on function public.get_report_filter_options(text) to authenticated;

commit;
