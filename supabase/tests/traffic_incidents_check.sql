-- Run only after the Phase 2, Phase 4, Phase 5 freshness, and Phase 5 incident migrations.
-- Execute this entire file in one Supabase SQL Editor transaction. Do not run selected statements.
-- All Auth profiles, roads, reports, incidents, and settings changes are rolled back.
begin;

do $$
begin
  if exists (
    select 1 from auth.users
    where id in (
      '50000000-0000-4000-8000-000000000001',
      '50000000-0000-4000-8000-000000000002',
      '50000000-0000-4000-8000-000000000003',
      '50000000-0000-4000-8000-000000000004',
      '50000000-0000-4000-8000-000000000005'
    )
    or email in (
      'phase5-incidents-admin@example.test',
      'phase5-incidents-officer-one@example.test',
      'phase5-incidents-officer-two@example.test',
      'phase5-incidents-finance@example.test',
      'phase5-incidents-inactive@example.test'
    )
  ) or exists (
    select 1 from public.roads
    where road_code in ('TST-INC-ACTIVE', 'TST-INC-INACTIVE')
  ) then
    raise exception 'A Phase 5 incident test fixture already exists; run the read-only residue check before proceeding.';
  end if;
end;
$$;

insert into auth.users (
  id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('50000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase5-incidents-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 5 Incident Admin"}', false, false),
  ('50000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase5-incidents-officer-one@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 5 Incident Officer One"}', false, false),
  ('50000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase5-incidents-officer-two@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 5 Incident Officer Two"}', false, false),
  ('50000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase5-incidents-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 5 Incident Finance"}', false, false),
  ('50000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'phase5-incidents-inactive@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 5 Incident Inactive"}', false, false);

update public.profiles
set role = case
      when email = 'phase5-incidents-admin@example.test' then 'administrator'::public.app_role
      when email = 'phase5-incidents-finance@example.test' then 'finance_officer'::public.app_role
      else 'traffic_officer'::public.app_role
    end,
    is_active = email <> 'phase5-incidents-inactive@example.test'
where email like 'phase5-incidents-%@example.test';

select set_config('request.jwt.claims', '{"sub":"50000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

insert into public.roads (road_code, name, area, latitude, longitude)
values
  ('TST-INC-ACTIVE', 'Synthetic Incident Road', 'Rollback Test Area', 10.123456, 11.123456),
  ('TST-INC-INACTIVE', 'Synthetic Inactive Incident Road', 'Rollback Test Area', 12.123456, 13.123456);

update public.roads set is_active = false where road_code = 'TST-INC-INACTIVE';
select set_config('test.phase5_incident_active_road_id', (select id::text from public.roads where road_code = 'TST-INC-ACTIVE'), true);
select set_config('test.phase5_incident_inactive_road_id', (select id::text from public.roads where road_code = 'TST-INC-INACTIVE'), true);

select set_config('request.jwt.claims', '{"sub":"50000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_incident_id uuid;
  v_condition_before text;
  v_condition_after text;
  v_reported_at timestamptz;
  v_reporter_id uuid;
  v_road_code text;
  v_status public.traffic_incident_status;
begin
  perform public.submit_traffic_report(
    current_setting('test.phase5_incident_active_road_id')::uuid,
    'heavy',
    'Synthetic condition independent of incidents'
  );
  select current_condition into v_condition_before
  from public.road_condition_status
  where id = current_setting('test.phase5_incident_active_road_id')::uuid;

  v_incident_id := public.create_traffic_incident(
    current_setting('test.phase5_incident_active_road_id')::uuid,
    'accident',
    'Synthetic officer-reported accident'
  );
  perform set_config('test.phase5_incident_officer_one_id', v_incident_id::text, true);

  select reported_at, reporting_officer_id, road_code, status
  into v_reported_at, v_reporter_id, v_road_code, v_status
  from public.traffic_incidents
  where id = v_incident_id;

  if v_reporter_id is distinct from auth.uid()
    or v_road_code <> 'TST-INC-ACTIVE'
    or v_status <> 'active'
    or v_reported_at < clock_timestamp() - interval '1 minute'
    or v_reported_at > clock_timestamp() then
    raise exception 'Incident identity, road snapshot, status, or server timestamp is incorrect';
  end if;

  select current_condition into v_condition_after
  from public.road_condition_status
  where id = current_setting('test.phase5_incident_active_road_id')::uuid;

  if v_condition_before <> 'heavy' or v_condition_after <> v_condition_before then
    raise exception 'Creating an incident changed the road traffic condition';
  end if;
  raise notice 'PASS: Officer incident creation uses the database identity/time and does not alter traffic conditions';

  begin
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
      current_setting('test.phase5_incident_active_road_id')::uuid,
      'FORGED-CODE',
      'Forged Road',
      'accident',
      'Attempted direct insert with forged identity and timestamp',
      '50000000-0000-4000-8000-000000000001',
      'Forged Administrator',
      '2000-01-01T00:00:00Z'
    );
    raise exception using errcode = 'P0001', message = 'Authenticated Officer inserted a forged incident';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated users cannot insert incidents or forge reporter identity/timestamp';
  end;

  begin
    update public.traffic_incidents
    set reporting_officer_id = '50000000-0000-4000-8000-000000000001',
        reported_at = '2000-01-01T00:00:00Z'
    where id = v_incident_id;
    raise exception using errcode = 'P0001', message = 'Authenticated Officer altered incident identity or timestamp';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated users cannot update incident identity or timestamps directly';
  end;

  if (select count(*) from public.traffic_incidents where status = 'active') <> 1 then
    raise exception 'The reporting officer should see their active incident';
  end if;
  raise notice 'PASS: incident row-level access includes the reporting officer''s incident';

  begin
    perform public.add_traffic_incident_evidence(
      v_incident_id,
      array['one.jpg', 'two.jpg', 'three.jpg', 'four.jpg']::text[]
    );
    raise exception using errcode = 'P0001', message = 'The database accepted more than three evidence images';
  exception when sqlstate '22023' then
    raise notice 'PASS: database evidence RPC enforces the three-image maximum';
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"50000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  if exists (select 1 from public.traffic_incidents) then
    raise exception 'A Traffic Officer read another officer''s incident';
  end if;
  raise notice 'PASS: Traffic Officers cannot read another reporter''s incident';

  begin
    perform public.resolve_traffic_incident(current_setting('test.phase5_incident_officer_one_id')::uuid, 'Unauthorized resolution');
    raise exception using errcode = 'P0001', message = 'A Traffic Officer resolved another officer''s incident';
  exception when insufficient_privilege then
    raise notice 'PASS: Traffic Officers cannot resolve another reporter''s incident';
  end;

  select set_config(
    'test.phase5_incident_officer_two_id',
    public.create_traffic_incident(
      current_setting('test.phase5_incident_active_road_id')::uuid,
      'vehicle_breakdown',
      'Synthetic second officer breakdown'
    )::text,
    true
  );

  perform public.resolve_traffic_incident(
    current_setting('test.phase5_incident_officer_two_id')::uuid,
    'Synthetic officer own resolution'
  );

  if (select status from public.traffic_incidents where id = current_setting('test.phase5_incident_officer_two_id')::uuid) <> 'resolved'
    or (select resolved_by from public.traffic_incidents where id = current_setting('test.phase5_incident_officer_two_id')::uuid) is distinct from auth.uid() then
    raise exception 'Traffic Officer could not resolve their own incident with server identity';
  end if;
  raise notice 'PASS: Traffic Officer can resolve their own incident';
end;
$$;

select set_config('request.jwt.claims', '{"sub":"50000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  if exists (select 1 from public.traffic_incidents) then
    raise exception 'Finance Officer unexpectedly read incidents';
  end if;

  begin
    perform public.create_traffic_incident(
      current_setting('test.phase5_incident_active_road_id')::uuid,
      'road_obstruction',
      'Unauthorized finance incident'
    );
    raise exception using errcode = 'P0001', message = 'Finance Officer created an incident';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officer has no incident read or create access';
  end;

  begin
    perform public.resolve_traffic_incident(current_setting('test.phase5_incident_officer_one_id')::uuid, null);
    raise exception using errcode = 'P0001', message = 'Finance Officer resolved an incident';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officer cannot resolve incidents';
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"50000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  if exists (select 1 from public.traffic_incidents) then
    raise exception 'Inactive account unexpectedly read incidents';
  end if;

  begin
    perform public.create_traffic_incident(
      current_setting('test.phase5_incident_active_road_id')::uuid,
      'road_closure',
      'Unauthorized inactive incident'
    );
    raise exception using errcode = 'P0001', message = 'Inactive account created an incident';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive accounts cannot read or create incidents';
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"50000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_admin_incident_id uuid;
  v_resolved_at timestamptz;
  v_resolver_id uuid;
  v_resolver_name text;
  v_current_condition text;
begin
  if (select count(*) from public.traffic_incidents) <> 2 then
    raise exception 'Administrator should see incidents from both Traffic Officers';
  end if;
  raise notice 'PASS: Administrator can view all incident reports';

  v_admin_incident_id := public.create_traffic_incident(
    current_setting('test.phase5_incident_active_road_id')::uuid,
    'road_obstruction',
    'Synthetic administrator obstruction'
  );

  perform public.resolve_traffic_incident(
    current_setting('test.phase5_incident_officer_one_id')::uuid,
    'Synthetic administrator resolution'
  );

  select resolved_at, resolved_by, resolved_by_name
  into v_resolved_at, v_resolver_id, v_resolver_name
  from public.traffic_incidents
  where id = current_setting('test.phase5_incident_officer_one_id')::uuid;

  if v_resolved_at is null
    or v_resolved_at > clock_timestamp()
    or v_resolved_at < clock_timestamp() - interval '1 minute'
    or v_resolver_id is distinct from auth.uid()
    or v_resolver_name <> 'Phase 5 Incident Admin'
    or (select status from public.traffic_incidents where id = current_setting('test.phase5_incident_officer_one_id')::uuid) <> 'resolved'
    or (select resolution_notes from public.traffic_incidents where id = current_setting('test.phase5_incident_officer_one_id')::uuid) <> 'Synthetic administrator resolution' then
    raise exception 'Resolution metadata or Administrator authority was not recorded correctly';
  end if;

  if not exists (
    select 1 from public.traffic_incidents
    where id = current_setting('test.phase5_incident_officer_one_id')::uuid
      and status = 'resolved'
  ) then
    raise exception 'Resolved incident did not remain in historical records';
  end if;
  raise notice 'PASS: Administrator can resolve any active incident and resolved history is retained';

  select current_condition into v_current_condition
  from public.road_condition_status
  where id = current_setting('test.phase5_incident_active_road_id')::uuid;
  if v_current_condition <> 'heavy' then
    raise exception 'Resolving incidents changed the road condition';
  end if;
  raise notice 'PASS: incident resolution does not change traffic conditions';

  begin
    perform public.resolve_traffic_incident(
      current_setting('test.phase5_incident_officer_one_id')::uuid,
      null
    );
    raise exception using errcode = 'P0001', message = 'A resolved incident was resolved a second time';
  exception when sqlstate '55000' then
    raise notice 'PASS: only Active incidents can transition to Resolved';
  end;

  begin
    perform public.create_traffic_incident(
      current_setting('test.phase5_incident_inactive_road_id')::uuid,
      'road_closure',
      'Synthetic inactive-road incident'
    );
    raise exception using errcode = 'P0001', message = 'An incident was created for an inactive road';
  exception when foreign_key_violation then
    raise notice 'PASS: incidents cannot be created on inactive roads';
  end;

  begin
    delete from public.traffic_incidents where id = v_admin_incident_id;
    raise exception using errcode = 'P0001', message = 'Authenticated Administrator deleted an incident';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated users cannot delete incidents';
  end;
end;
$$;

reset role;
set local role service_role;

do $$
declare
  v_public boolean;
  v_file_size_limit bigint;
  v_mime_types text[];
  v_policy_count integer;
begin
  select public, file_size_limit, allowed_mime_types
  into v_public, v_file_size_limit, v_mime_types
  from storage.buckets
  where id = 'traffic-incident-evidence';

  if not found or v_public or v_file_size_limit <> 5242880
    or not (v_mime_types @> array['image/jpeg', 'image/png', 'image/webp']::text[])
    or cardinality(v_mime_types) <> 3 then
    raise exception 'Incident evidence bucket is not private or does not enforce the approved limits';
  end if;

  select count(*) into v_policy_count
  from pg_policies
  where schemaname = 'storage'
    and tablename = 'objects'
    and policyname in (
      'traffic_incident_evidence_read_authorized',
      'traffic_incident_evidence_upload_authorized',
      'traffic_incident_evidence_cleanup_unattached'
    );

  if v_policy_count <> 3 then
    raise exception 'Expected incident evidence access policies were not created';
  end if;
  raise notice 'PASS: private evidence bucket and role/path-scoped Storage policies exist';
end;
$$;

rollback;
