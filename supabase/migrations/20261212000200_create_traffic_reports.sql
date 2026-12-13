create type public.traffic_condition as enum (
  'free_flowing',
  'moderate',
  'heavy',
  'blocked'
);

create table public.traffic_reports (
  id uuid primary key default gen_random_uuid(),
  road_id uuid not null references public.roads (id) on delete restrict,
  condition public.traffic_condition not null,
  submitted_at timestamptz not null default now(),
  reporting_officer_id uuid not null references auth.users (id) on delete restrict,
  description text check (description is null or length(description) <= 1000),
  is_demo boolean not null default false
);

create index traffic_reports_road_submitted_index
  on public.traffic_reports (road_id, submitted_at desc, id desc);
create index traffic_reports_officer_index
  on public.traffic_reports (reporting_officer_id, submitted_at desc);

create function public.is_active_traffic_officer()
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
      and role = 'traffic_officer'::public.app_role
      and is_active
  );
$$;

revoke all on function public.is_active_traffic_officer() from public, anon;
grant execute on function public.is_active_traffic_officer() to authenticated;

create function public.submit_traffic_report(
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

  insert into public.traffic_reports (
    road_id,
    condition,
    submitted_at,
    reporting_officer_id,
    description,
    is_demo
  ) values (
    p_road_id,
    p_condition,
    clock_timestamp(),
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

alter table public.traffic_reports enable row level security;

revoke all on table public.traffic_reports from public, anon, authenticated;
grant select on table public.traffic_reports to authenticated;
grant all on table public.traffic_reports to service_role;

create policy traffic_reports_select_active_profiles
on public.traffic_reports
for select
to authenticated
using ((select public.has_active_profile()));

create view public.road_condition_status
with (security_invoker = true)
as
select
  r.id,
  r.road_code,
  r.name,
  r.area,
  r.description,
  r.road_type,
  r.latitude,
  r.longitude,
  r.is_active,
  coalesce(latest.condition::text, 'unknown') as current_condition,
  latest.submitted_at as latest_report_at,
  latest.reporting_officer_id as latest_reporter_id,
  coalesce(latest.is_demo, false) as is_demo
from public.roads as r
left join lateral (
  select
    report.condition,
    report.submitted_at,
    report.reporting_officer_id,
    report.is_demo
  from public.traffic_reports as report
  where report.road_id = r.id
  order by report.submitted_at desc, report.id desc
  limit 1
) as latest on true;

revoke all on table public.road_condition_status from public, anon;
grant select on table public.road_condition_status to authenticated, service_role;
