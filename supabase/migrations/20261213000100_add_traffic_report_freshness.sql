begin;

create table public.traffic_settings (
  setting_id smallint primary key default 1 check (setting_id = 1),
  default_validity_minutes integer not null default 30
    check (default_validity_minutes between 1 and 1440),
  backfill_cutoff_at timestamptz not null default transaction_timestamp()
);

insert into public.traffic_settings (setting_id, default_validity_minutes)
values (1, 30);

alter table public.traffic_reports
  add column validity_minutes integer,
  add column expires_at timestamptz;

update public.traffic_reports
set validity_minutes = 30,
    expires_at = submitted_at + interval '30 minutes';

alter table public.traffic_reports
  alter column validity_minutes set not null,
  alter column expires_at set not null,
  add constraint traffic_reports_validity_minutes_range
    check (validity_minutes between 1 and 1440),
  add constraint traffic_reports_expiry_matches_snapshot
    check (expires_at = submitted_at + make_interval(mins => validity_minutes));

alter table public.traffic_settings enable row level security;
revoke all on table public.traffic_settings from public, anon, authenticated;
grant select on table public.traffic_settings to authenticated;
grant update (default_validity_minutes) on table public.traffic_settings to authenticated;
grant all on table public.traffic_settings to service_role;

create policy traffic_settings_select_administrator
on public.traffic_settings
for select
to authenticated
using ((select public.is_active_administrator()));

create policy traffic_settings_update_administrator
on public.traffic_settings
for update
to authenticated
using ((select public.is_active_administrator()))
with check ((select public.is_active_administrator()));

create function public.set_default_traffic_validity(p_validity_minutes integer)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not (select public.is_active_administrator()) then
    raise exception 'An active Administrator account is required to change traffic settings.'
      using errcode = '42501';
  end if;

  if p_validity_minutes is null or p_validity_minutes not between 1 and 1440 then
    raise exception 'Traffic report validity must be between 1 and 1440 minutes.'
      using errcode = '22023';
  end if;

  update public.traffic_settings
  set default_validity_minutes = p_validity_minutes
  where setting_id = 1;

  if not found then
    raise exception 'The traffic settings row is missing.'
      using errcode = '55000';
  end if;

  return p_validity_minutes;
end;
$$;

revoke all on function public.set_default_traffic_validity(integer) from public, anon;
grant execute on function public.set_default_traffic_validity(integer) to authenticated;

create function public.traffic_report_freshness_at(
  p_submitted_at timestamptz,
  p_validity_minutes integer,
  p_expires_at timestamptz,
  p_evaluated_at timestamptz
)
returns text
language sql
immutable
strict
set search_path = ''
as $$
  select case
    when p_evaluated_at >= p_expires_at then 'expired'
    when p_evaluated_at >= p_submitted_at + (pg_catalog.make_interval(mins => p_validity_minutes) * 0.75)
      then 'becoming_outdated'
    else 'fresh'
  end;
$$;

revoke all on function public.traffic_report_freshness_at(timestamptz, integer, timestamptz, timestamptz)
  from public, anon;
grant execute on function public.traffic_report_freshness_at(timestamptz, integer, timestamptz, timestamptz)
  to authenticated, service_role;

create view public.traffic_report_freshness
with (security_invoker = true)
as
with evaluated_reports as (
  select
    report.*,
    statement_timestamp() as evaluated_at,
    public.traffic_report_freshness_at(
      report.submitted_at,
      report.validity_minutes,
      report.expires_at,
      statement_timestamp()
    ) as freshness_status
  from public.traffic_reports as report
)
select
  evaluated_reports.*,
  case evaluated_reports.freshness_status
    when 'fresh' then evaluated_reports.submitted_at
      + (pg_catalog.make_interval(mins => evaluated_reports.validity_minutes) * 0.75)
    when 'becoming_outdated' then evaluated_reports.expires_at
    else null
  end as next_transition_at
from evaluated_reports;

revoke all on table public.traffic_report_freshness from public, anon;
grant select on table public.traffic_report_freshness to authenticated, service_role;

create or replace function public.submit_traffic_report(
  p_road_id uuid,
  p_condition public.traffic_condition,
  p_description text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report_id uuid;
  v_validity_minutes integer;
  v_submitted_at timestamptz;
begin
  if not (select public.is_active_traffic_officer()) then
    raise exception 'An active Traffic Officer account is required to submit a report.'
      using errcode = '42501';
  end if;

  if p_road_id is null or p_condition is null then
    raise exception 'A road and traffic condition are required.'
      using errcode = '22023';
  end if;

  if p_description is not null and length(btrim(p_description)) > 1000 then
    raise exception 'The report note must be 1000 characters or fewer.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.roads
    where id = p_road_id
      and is_active
  ) then
    raise exception 'Choose an existing active road.'
      using errcode = '23503';
  end if;

  select settings.default_validity_minutes
  into v_validity_minutes
  from public.traffic_settings as settings
  where settings.setting_id = 1;

  if v_validity_minutes is null then
    raise exception 'The traffic settings row is missing.'
      using errcode = '55000';
  end if;

  v_submitted_at := clock_timestamp();

  insert into public.traffic_reports (
    road_id,
    condition,
    submitted_at,
    validity_minutes,
    expires_at,
    reporting_officer_id,
    description,
    is_demo
  ) values (
    p_road_id,
    p_condition,
    v_submitted_at,
    v_validity_minutes,
    v_submitted_at + pg_catalog.make_interval(mins => v_validity_minutes),
    (select auth.uid()),
    nullif(btrim(p_description), ''),
    false
  )
  returning id into v_report_id;

  return v_report_id;
end;
$$;

revoke all on function public.submit_traffic_report(uuid, public.traffic_condition, text) from public, anon;
grant execute on function public.submit_traffic_report(uuid, public.traffic_condition, text) to authenticated;

revoke insert, update, delete on table public.traffic_reports from public, anon, authenticated;

create or replace view public.road_condition_status
with (security_invoker = true)
as
with evaluation as (
  select statement_timestamp() as evaluated_at
)
select
  road.id,
  road.road_code,
  road.name,
  road.area,
  road.description,
  road.road_type,
  road.latitude,
  road.longitude,
  road.is_active,
  coalesce(current_report.condition::text, 'unknown') as current_condition,
  latest_report.submitted_at as latest_report_at,
  latest_report.reporting_officer_id as latest_reporter_id,
  coalesce(latest_report.is_demo, false) as is_demo,
  current_report.id as current_report_id,
  current_report.submitted_at as current_report_at,
  current_report.reporting_officer_id as current_reporter_id,
  coalesce(current_report.is_demo, false) as current_is_demo,
  coalesce(current_report.freshness_status, 'unknown') as freshness_status,
  coalesce(latest_report.freshness_status, 'unknown') as latest_report_freshness,
  current_report.next_transition_at,
  evaluation.evaluated_at
from public.roads as road
cross join evaluation
left join lateral (
  select report.*
  from public.traffic_report_freshness as report
  where report.road_id = road.id
  order by report.submitted_at desc, report.id desc
  limit 1
) as latest_report on true
left join lateral (
  select report.*
  from public.traffic_report_freshness as report
  where report.road_id = road.id
    and report.expires_at > evaluation.evaluated_at
  order by report.submitted_at desc, report.id desc
  limit 1
) as current_report on true;

revoke all on table public.road_condition_status from public, anon;
grant select on table public.road_condition_status to authenticated, service_role;

commit;
