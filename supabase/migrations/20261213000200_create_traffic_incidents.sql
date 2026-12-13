begin;

create type public.traffic_incident_type as enum (
  'accident',
  'vehicle_breakdown',
  'road_obstruction',
  'road_closure',
  'other_traffic_disruption'
);

create type public.traffic_incident_status as enum ('active', 'resolved');

create table public.traffic_incidents (
  id uuid primary key default gen_random_uuid(),
  road_id uuid not null references public.roads (id) on delete restrict,
  road_code text not null,
  road_name text not null,
  incident_type public.traffic_incident_type not null,
  description text not null check (length(btrim(description)) between 1 and 2000),
  reporting_officer_id uuid not null references public.profiles (id) on delete restrict,
  reporting_officer_name text not null check (length(btrim(reporting_officer_name)) > 0),
  reported_at timestamptz not null,
  status public.traffic_incident_status not null default 'active',
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete restrict,
  resolved_by_name text,
  resolution_notes text check (resolution_notes is null or length(resolution_notes) <= 2000),
  evidence_paths text[] not null default '{}',
  constraint traffic_incidents_evidence_limit check (cardinality(evidence_paths) <= 3),
  constraint traffic_incidents_resolution_state check (
    (status = 'active' and resolved_at is null and resolved_by is null and resolved_by_name is null and resolution_notes is null)
    or
    (status = 'resolved' and resolved_at is not null and resolved_by is not null
      and resolved_by_name is not null and length(btrim(resolved_by_name)) > 0)
  )
);

comment on column public.traffic_incidents.road_name is
  'Road name snapshot retained for readable incident history if the monitored road is later edited.';
comment on column public.traffic_incidents.reporting_officer_name is
  'Reporter name snapshot retained for historical display without widening profile RLS.';

create index traffic_incidents_active_reported_index
  on public.traffic_incidents (reported_at desc, id desc)
  where status = 'active';
create index traffic_incidents_active_road_reported_index
  on public.traffic_incidents (road_id, reported_at desc, id desc)
  where status = 'active';
create index traffic_incidents_resolved_reported_index
  on public.traffic_incidents (reported_at desc, id desc)
  where status = 'resolved';
create index traffic_incidents_reporter_history_index
  on public.traffic_incidents (reporting_officer_id, reported_at desc, id desc);

alter table public.traffic_incidents enable row level security;
revoke all on table public.traffic_incidents from public, anon, authenticated;
grant select on table public.traffic_incidents to authenticated;
grant all on table public.traffic_incidents to service_role;

create policy traffic_incidents_select_administrator_or_reporting_officer
on public.traffic_incidents
for select
to authenticated
using (
  (select public.is_active_administrator())
  or (
    (select public.is_active_traffic_officer())
    and reporting_officer_id = (select auth.uid())
  )
);

create function public.create_traffic_incident(
  p_road_id uuid,
  p_incident_type public.traffic_incident_type,
  p_description text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_incident_id uuid;
  v_road_code text;
  v_road_name text;
  v_reporter_name text;
begin
  if not (
    (select public.is_active_administrator())
    or (select public.is_active_traffic_officer())
  ) then
    raise exception 'An active Administrator or Traffic Officer account is required to report an incident.'
      using errcode = '42501';
  end if;

  if p_road_id is null or p_incident_type is null
    or p_description is null
    or length(btrim(p_description)) not between 1 and 2000 then
    raise exception 'Choose an incident type and active road, and provide a description of 1 to 2,000 characters.'
      using errcode = '22023';
  end if;

  select road.road_code, road.name
  into v_road_code, v_road_name
  from public.roads as road
  where road.id = p_road_id
    and road.is_active;

  if not found then
    raise exception 'Choose an existing active road.'
      using errcode = '23503';
  end if;

  select profile.full_name
  into v_reporter_name
  from public.profiles as profile
  where profile.id = v_actor_id
    and profile.is_active;

  if v_reporter_name is null then
    raise exception 'An active profile is required to report an incident.'
      using errcode = '42501';
  end if;

  insert into public.traffic_incidents (
    road_id,
    road_code,
    road_name,
    incident_type,
    description,
    reporting_officer_id,
    reporting_officer_name,
    reported_at
  ) values (
    p_road_id,
    v_road_code,
    v_road_name,
    p_incident_type,
    btrim(p_description),
    v_actor_id,
    v_reporter_name,
    clock_timestamp()
  )
  returning id into v_incident_id;

  return v_incident_id;
end;
$$;

revoke all on function public.create_traffic_incident(uuid, public.traffic_incident_type, text)
  from public, anon;
grant execute on function public.create_traffic_incident(uuid, public.traffic_incident_type, text)
  to authenticated;

create function public.add_traffic_incident_evidence(
  p_incident_id uuid,
  p_evidence_paths text[]
)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_reporter_id uuid;
  v_status public.traffic_incident_status;
  v_existing_paths text[];
  v_stored_path_count bigint;
begin
  if not (
    (select public.is_active_administrator())
    or (select public.is_active_traffic_officer())
  ) then
    raise exception 'An active Administrator or Traffic Officer account is required to attach evidence.'
      using errcode = '42501';
  end if;

  if p_evidence_paths is null or cardinality(p_evidence_paths) not between 1 and 3 then
    raise exception 'Attach between one and three evidence images at a time.'
      using errcode = '22023';
  end if;

  select incident.reporting_officer_id, incident.status, incident.evidence_paths
  into v_reporter_id, v_status, v_existing_paths
  from public.traffic_incidents as incident
  where incident.id = p_incident_id
  for update;

  if not found then
    raise exception 'The incident was not found.' using errcode = '23503';
  end if;

  if not (select public.is_active_administrator()) and v_reporter_id <> v_actor_id then
    raise exception 'Traffic Officers may attach evidence only to incidents they reported.'
      using errcode = '42501';
  end if;

  if v_status <> 'active' then
    raise exception 'Evidence can be attached only to an active incident.' using errcode = '55000';
  end if;

  if cardinality(v_existing_paths) + cardinality(p_evidence_paths) > 3
    or cardinality(p_evidence_paths) <> (
      select count(distinct evidence_path)
      from unnest(p_evidence_paths) as uploaded(evidence_path)
    )
    or v_existing_paths && p_evidence_paths then
    raise exception 'An incident may have no more than three distinct evidence images.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from unnest(p_evidence_paths) as uploaded(evidence_path)
    where uploaded.evidence_path is null
      or split_part(uploaded.evidence_path, '/', 1) <> v_actor_id::text
      or split_part(uploaded.evidence_path, '/', 2) <> p_incident_id::text
      or cardinality(string_to_array(uploaded.evidence_path, '/')) <> 3
      or uploaded.evidence_path !~ '\.(jpg|jpeg|png|webp)$'
  ) then
    raise exception 'Evidence must use an authorized incident path and an approved image format.'
      using errcode = '22023';
  end if;

  select count(*)
  into v_stored_path_count
  from storage.objects as object
  where object.bucket_id = 'traffic-incident-evidence'
    and object.name = any(p_evidence_paths);

  if v_stored_path_count <> cardinality(p_evidence_paths) then
    raise exception 'Every evidence image must be uploaded before it is attached.'
      using errcode = '23503';
  end if;

  update public.traffic_incidents
  set evidence_paths = v_existing_paths || p_evidence_paths
  where id = p_incident_id;

  return v_existing_paths || p_evidence_paths;
end;
$$;

revoke all on function public.add_traffic_incident_evidence(uuid, text[]) from public, anon;
grant execute on function public.add_traffic_incident_evidence(uuid, text[]) to authenticated;

create function public.resolve_traffic_incident(
  p_incident_id uuid,
  p_resolution_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_reporter_id uuid;
  v_status public.traffic_incident_status;
  v_resolver_name text;
begin
  if not (
    (select public.is_active_administrator())
    or (select public.is_active_traffic_officer())
  ) then
    raise exception 'An active Administrator or Traffic Officer account is required to resolve an incident.'
      using errcode = '42501';
  end if;

  if p_resolution_notes is not null and length(p_resolution_notes) > 2000 then
    raise exception 'Resolution notes must be 2,000 characters or fewer.' using errcode = '22023';
  end if;

  select incident.reporting_officer_id, incident.status
  into v_reporter_id, v_status
  from public.traffic_incidents as incident
  where incident.id = p_incident_id
  for update;

  if not found then
    raise exception 'The incident was not found.' using errcode = '23503';
  end if;

  if not (select public.is_active_administrator()) and v_reporter_id <> v_actor_id then
    raise exception 'Traffic Officers may resolve only incidents they reported.'
      using errcode = '42501';
  end if;

  if v_status <> 'active' then
    raise exception 'Only an active incident can be resolved.' using errcode = '55000';
  end if;

  select profile.full_name
  into v_resolver_name
  from public.profiles as profile
  where profile.id = v_actor_id
    and profile.is_active;

  if v_resolver_name is null then
    raise exception 'An active profile is required to resolve an incident.' using errcode = '42501';
  end if;

  update public.traffic_incidents
  set status = 'resolved',
      resolved_at = clock_timestamp(),
      resolved_by = v_actor_id,
      resolved_by_name = v_resolver_name,
      resolution_notes = nullif(btrim(p_resolution_notes), '')
  where id = p_incident_id;

  return p_incident_id;
end;
$$;

revoke all on function public.resolve_traffic_incident(uuid, text) from public, anon;
grant execute on function public.resolve_traffic_incident(uuid, text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'traffic-incident-evidence',
  'traffic-incident-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
);

create policy traffic_incident_evidence_read_authorized
on storage.objects
for select
to authenticated
using (
  bucket_id = 'traffic-incident-evidence'
  and (
    (select public.is_active_administrator())
    or (
      (select public.is_active_traffic_officer())
      and exists (
        select 1
        from public.traffic_incidents as incident
        where incident.id::text = (storage.foldername(name))[2]
          and incident.reporting_officer_id = (select auth.uid())
          and name = any(incident.evidence_paths)
      )
    )
  )
);

create policy traffic_incident_evidence_upload_authorized
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'traffic-incident-evidence'
  and cardinality(storage.foldername(name)) = 2
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (
    (select public.is_active_administrator())
    or (select public.is_active_traffic_officer())
  )
  and exists (
    select 1
    from public.traffic_incidents as incident
    where incident.id::text = (storage.foldername(name))[2]
      and incident.status = 'active'
      and (
        (select public.is_active_administrator())
        or incident.reporting_officer_id = (select auth.uid())
      )
  )
);

create policy traffic_incident_evidence_cleanup_unattached
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'traffic-incident-evidence'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (
    (select public.is_active_administrator())
    or (select public.is_active_traffic_officer())
  )
  and not exists (
    select 1
    from public.traffic_incidents as incident
    where incident.id::text = (storage.foldername(name))[2]
      and name = any(incident.evidence_paths)
  )
);

commit;
